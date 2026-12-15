import "dotenv/config";
import express from "express";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import Stripe from "stripe";
import {
  createInfluencer,
  getAdminDashboardData,
  getInfluencerByCode,
  getInfluencerById,
  getInfluencerByPromotionCode,
  markCommissionPaid,
  saveCommission,
  setInfluencerInactive,
} from "./affiliate-store.mjs";
import {
  adminIsConfigured,
  authenticateAdmin,
  clearAdminSessionCookie,
  setAdminSessionCookie,
  verifyAdminSession,
} from "./admin-auth.mjs";

const app = express();
const port = Number(process.env.PORT || 4242);
const baseUrl = process.env.PUBLIC_BASE_URL || `http://localhost:${port}`;
const root = path.dirname(fileURLToPath(import.meta.url));

const productPrices = {
  original: process.env.STRIPE_PRICE_ORIGINAL,
  mocha: process.env.STRIPE_PRICE_MOCHA,
  vanilla: process.env.STRIPE_PRICE_VANILLA,
  // Future (uncomment + set env vars when Stripe prices exist):
  // water_bottle: process.env.STRIPE_PRICE_WATER_BOTTLE,
  // minimal_gear: process.env.STRIPE_PRICE_MINIMAL_GEAR,
  // hoodie: process.env.STRIPE_PRICE_HOODIE,
  // tumbler: process.env.STRIPE_PRICE_TUMBLER,
  // sticker_pack: process.env.STRIPE_PRICE_STICKER_PACK,
};

function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  return key && key.startsWith("sk_") && !key.includes("replace_me")
    ? new Stripe(key)
    : null;
}

function requireAdmin(request, response, next) {
  if (!adminIsConfigured()) {
    return response.status(503).json({ error: "Admin access is not configured." });
  }
  if (!verifyAdminSession(request)) {
    return response.status(401).json({ error: "Sign in to manage influencer codes." });
  }
  return next();
}

function requireSameOrigin(request, response, next) {
  if (request.get("origin") !== new URL(baseUrl).origin) {
    return response.status(403).json({ error: "This request must come from the PER4MANCE site." });
  }
  return next();
}

function normalizeCode(value) {
  return typeof value === "string" ? value.trim().toUpperCase() : "";
}

function validPercent(value, minimum = 1, maximum = 50) {
  return Number.isInteger(value) && value >= minimum && value <= maximum;
}

async function recordPaidCheckout(stripe, session) {
  if (session.payment_status !== "paid") return;
  const influencerId = session.metadata?.affiliate_id;
  const influencer = influencerId ? getInfluencerById(influencerId) : null;
  if (!influencer || !session.id || !Number.isInteger(session.amount_subtotal)) return;

  const discountAmount = Math.max(0, session.total_details?.amount_discount || 0);
  const commissionBase = Math.max(0, session.amount_subtotal - discountAmount);
  const commissionAmount = Math.round(commissionBase * influencer.commission_percent / 100);
  saveCommission({
    stripe_session_id: session.id,
    influencer_id: influencer.id,
    currency: (session.currency || "usd").toLowerCase(),
    subtotal_amount: session.amount_subtotal,
    discount_amount: discountAmount,
    commission_base: commissionBase,
    commission_amount: commissionAmount,
    created_at: new Date().toISOString(),
  });
}

app.post("/api/stripe/webhook", express.raw({ type: "application/json", limit: "1mb" }), async (request, response) => {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.get("stripe-signature");
  if (!stripe || !webhookSecret || webhookSecret.includes("replace_me")) {
    return response.status(503).json({ error: "Stripe webhook processing is not configured." });
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(request.body, signature, webhookSecret);
  } catch (error) {
    console.warn("Rejected Stripe webhook:", error.message);
    return response.status(400).json({ error: "Invalid Stripe webhook signature." });
  }

  try {
    if (
      event.type === "checkout.session.completed" ||
      event.type === "checkout.session.async_payment_succeeded"
    ) {
      await recordPaidCheckout(stripe, event.data.object);
    }
    return response.json({ received: true });
  } catch (error) {
    console.error("Could not process Stripe webhook:", error.message);
    return response.status(500).json({ error: "Webhook processing failed; Stripe can retry delivery." });
  }
});

app.use(express.json({ limit: "10kb" }));

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.post("/api/influencer-codes/validate", async (request, response) => {
  const code = normalizeCode(request.body?.code);
  if (!/^[A-Z0-9]{3,20}$/.test(code)) {
    return response.status(400).json({ error: "Enter a valid creator code." });
  }

  const influencer = getInfluencerByCode(code);
  if (!influencer || !influencer.active) {
    return response.status(404).json({ error: "That creator code isn't active." });
  }
  if (influencer.max_redemptions && influencer.redemption_count >= influencer.max_redemptions) {
    return response.status(410).json({ error: "That creator code has reached its redemption limit." });
  }

  const stripe = getStripe();
  if (!stripe) {
    return response.status(503).json({ error: "Creator-code checkout is not configured yet." });
  }

  try {
    const promotionCode = await stripe.promotionCodes.retrieve(influencer.promotion_code_id);
    if (!promotionCode.active) {
      return response.status(404).json({ error: "That creator code isn't active." });
    }
    return response.json({
      code: influencer.code,
      discountPercent: influencer.discount_percent,
    });
  } catch (error) {
    console.error("Could not validate creator code:", error.message);
    return response.status(502).json({ error: "We couldn't verify that code right now. Try again shortly." });
  }
});

app.post("/api/create-checkout-session", async (request, response) => {
  const { items } = request.body ?? {};
  const influencerCode = request.body?.influencerCode === undefined
    ? ""
    : normalizeCode(request.body.influencerCode);
  if (!Array.isArray(items) || items.length === 0 || items.length > 10) {
    return response.status(400).json({ error: "Add at least one product to your cart." });
  }

  const quantities = new Map();
  for (const item of items) {
    const { productId, quantity } = item ?? {};
    if (
      typeof productId !== "string" ||
      !Object.hasOwn(productPrices, productId) ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 10
    ) {
      return response.status(400).json({ error: "Your cart contains an invalid item." });
    }
    quantities.set(productId, (quantities.get(productId) || 0) + quantity);
  }

  for (const quantity of quantities.values()) {
    if (quantity > 10) {
      return response.status(400).json({ error: "You can order up to 10 of each product." });
    }
  }

  const stripe = getStripe();
  if (!stripe) {
    return response.status(503).json({ error: "Checkout is not configured yet." });
  }

  const lineItems = [];
  for (const [productId, quantity] of quantities) {
    const price = productPrices[productId];
    if (!price || !price.startsWith("price_") || price === "price_replace_me") {
      return response.status(503).json({ error: "Product pricing is not configured yet." });
    }
    lineItems.push({ price, quantity });
  }

  let influencer = null;
  if (influencerCode) {
    influencer = getInfluencerByCode(influencerCode);
    if (!influencer || !influencer.active) {
      return response.status(400).json({ error: "That creator code isn't active." });
    }
    if (influencer.max_redemptions && influencer.redemption_count >= influencer.max_redemptions) {
      return response.status(410).json({ error: "That creator code has reached its redemption limit." });
    }
  }

  try {
    const sessionParams = {
      mode: "payment",
      line_items: lineItems,
      success_url: `${baseUrl}/?checkout=success`,
      cancel_url: `${baseUrl}/?checkout=cancelled`,
      shipping_address_collection: { allowed_countries: ["US"] },
      billing_address_collection: "auto",
      metadata: {
        storefront: "per4mance",
        ...(influencer ? {
          affiliate_id: influencer.id,
          affiliate_code: influencer.code,
        } : {}),
      },
    };

    if (influencer) {
      sessionParams.discounts = [{ promotion_code: influencer.promotion_code_id }];
    }

    const session = await stripe.checkout.sessions.create(sessionParams);
    return response.json({ url: session.url });
  } catch (error) {
    console.error("Stripe Checkout session creation failed:", error.message);
    return response.status(502).json({ error: "We couldn't start checkout. Please try again." });
  }
});

app.get("/admin", (_request, response) => {
  response.setHeader("Cache-Control", "no-store");
  response.sendFile(path.join(root, "admin.html"));
});

app.post("/api/admin/login", requireSameOrigin, (request, response) => {
  const result = authenticateAdmin(request, request.body?.username, request.body?.password);
  if (!result.ok) {
    if (result.retryAfter) response.setHeader("Retry-After", String(result.retryAfter));
    return response.status(result.status).json({ error: result.error });
  }
  setAdminSessionCookie(response, result.username, baseUrl);
  return response.json({ authenticated: true });
});

app.get("/api/admin/session", (request, response) => {
  if (!adminIsConfigured()) {
    return response.status(503).json({ error: "Admin access is not configured." });
  }
  return response.json({ authenticated: verifyAdminSession(request) });
});

app.post("/api/admin/logout", requireSameOrigin, (request, response) => {
  clearAdminSessionCookie(response, baseUrl);
  return response.json({ authenticated: false });
});

app.get("/api/admin/dashboard", requireAdmin, (_request, response) => {
  response.json(getAdminDashboardData());
});

app.post("/api/admin/influencers", requireSameOrigin, requireAdmin, async (request, response) => {
  const name = typeof request.body?.name === "string" ? request.body.name.trim() : "";
  const code = normalizeCode(request.body?.code);
  const discountPercent = request.body?.discountPercent;
  const commissionPercent = request.body?.commissionPercent;
  const maxRedemptions = request.body?.maxRedemptions === "" || request.body?.maxRedemptions == null
    ? null
    : Number(request.body.maxRedemptions);

  if (name.length < 2 || name.length > 80) {
    return response.status(400).json({ error: "Creator name must be between 2 and 80 characters." });
  }
  if (!/^[A-Z0-9]{3,20}$/.test(code)) {
    return response.status(400).json({ error: "Codes must be 3–20 letters or numbers." });
  }
  if (!validPercent(discountPercent, 1, 50)) {
    return response.status(400).json({ error: "Follower discount must be between 1% and 50%." });
  }
  if (!validPercent(commissionPercent, 1, 50)) {
    return response.status(400).json({ error: "Creator commission must be between 1% and 50%." });
  }
  if (maxRedemptions !== null && (!Number.isInteger(maxRedemptions) || maxRedemptions < 1 || maxRedemptions > 100000)) {
    return response.status(400).json({ error: "Redemption limit must be between 1 and 100,000, or left blank." });
  }
  if (getInfluencerByCode(code)) {
    return response.status(409).json({ error: "That code is already in use." });
  }

  const stripe = getStripe();
  if (!stripe) {
    return response.status(503).json({ error: "Stripe is not configured yet." });
  }

  const id = randomUUID();
  let coupon;
  let promotionCode;
  try {
    coupon = await stripe.coupons.create({
      name: `${name} creator discount`,
      percent_off: discountPercent,
      duration: "once",
      ...(maxRedemptions ? { max_redemptions: maxRedemptions } : {}),
      metadata: { affiliate_id: id, creator_name: name },
    });
    promotionCode = await stripe.promotionCodes.create({
      coupon: coupon.id,
      code,
      ...(maxRedemptions ? { max_redemptions: maxRedemptions } : {}),
      metadata: {
        affiliate_id: id,
        creator_name: name,
        commission_percent: String(commissionPercent),
      },
    });

    const influencer = createInfluencer({
      id,
      name,
      code,
      promotion_code_id: promotionCode.id,
      coupon_id: coupon.id,
      discount_percent: discountPercent,
      commission_percent: commissionPercent,
      max_redemptions: maxRedemptions,
      created_at: new Date().toISOString(),
    });
    return response.status(201).json({ influencer });
  } catch (error) {
    if (promotionCode) {
      try {
        await stripe.promotionCodes.update(promotionCode.id, { active: false });
      } catch (cleanupError) {
        console.error("Could not deactivate incomplete creator promotion:", cleanupError.message);
      }
    }
    if (coupon && !promotionCode) {
      try {
        await stripe.coupons.del(coupon.id);
      } catch (cleanupError) {
        console.error("Could not remove incomplete creator coupon:", cleanupError.message);
      }
    }
    console.error("Could not create influencer code:", error.message);
    const duplicateCode = error.code === "resource_already_exists";
    return response.status(duplicateCode ? 409 : 502).json({
      error: duplicateCode ? "That code is already in use in Stripe." : "We couldn't create the Stripe promotion. Check the Stripe setup and try again.",
    });
  }
});

app.post("/api/admin/influencers/:id/deactivate", requireSameOrigin, requireAdmin, async (request, response) => {
  const influencer = getInfluencerById(request.params.id);
  if (!influencer || !influencer.active) {
    return response.status(404).json({ error: "Active creator code not found." });
  }
  const stripe = getStripe();
  if (!stripe) {
    return response.status(503).json({ error: "Stripe is not configured yet." });
  }

  try {
    await stripe.promotionCodes.update(influencer.promotion_code_id, { active: false });
    setInfluencerInactive(influencer.id);
    return response.json({ active: false });
  } catch (error) {
    console.error("Could not deactivate influencer code:", error.message);
    return response.status(502).json({ error: "We couldn't deactivate this code in Stripe. Please try again." });
  }
});

app.post("/api/admin/commissions/:id/mark-paid", requireSameOrigin, requireAdmin, (request, response) => {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return response.status(400).json({ error: "Invalid commission record." });
  }
  if (!markCommissionPaid(id)) {
    return response.status(409).json({ error: "This commission is no longer pending." });
  }
  return response.json({ paid: true });
});

app.use(express.static(root, { index: "index.html", dotfiles: "deny" }));

if (process.env.NODE_ENV !== "test") {
  app.listen(port, () => {
    console.log(`PER4MANCE storefront running at ${baseUrl}`);
  });
}

export { app };
