import assert from "node:assert/strict";
import { after, test } from "node:test";

process.env.NODE_ENV = "test";
process.env.STRIPE_SECRET_KEY = "";
process.env.STRIPE_WEBHOOK_SECRET = "";
process.env.AFFILIATE_DB_PATH = ":memory:";
process.env.ADMIN_USERNAME = "test-admin";
process.env.ADMIN_PASSWORD = "this-is-a-test-password";
process.env.ADMIN_SESSION_SECRET = "test-session-secret-with-more-than-32-characters";
const { app } = await import("./server.mjs");
const affiliateStore = await import("./affiliate-store.mjs");
const server = app.listen(0);
const baseUrl = `http://127.0.0.1:${server.address().port}`;

after(() => new Promise((resolve, reject) => {
  server.close((error) => error ? reject(error) : resolve());
}));

test("checkout validates cart contents before reporting missing Stripe setup", async () => {
  const health = await fetch(`${baseUrl}/api/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: "ok" });

  const invalidProduct = await fetch(`${baseUrl}/api/create-checkout-session`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ items: [{ productId: "unlisted", quantity: 1 }] }),
  });
  assert.equal(invalidProduct.status, 400);

  const invalidQuantity = await fetch(`${baseUrl}/api/create-checkout-session`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ items: [{ productId: "original", quantity: 11 }] }),
  });
  assert.equal(invalidQuantity.status, 400);

  const validCart = await fetch(`${baseUrl}/api/create-checkout-session`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ items: [{ productId: "original", quantity: 1 }] }),
  });
  assert.equal(validCart.status, 503);
  assert.deepEqual(await validCart.json(), { error: "Checkout is not configured yet." });
});

test("admin endpoints require a same-origin sign-in", async () => {
  const unauthenticated = await fetch(`${baseUrl}/api/admin/dashboard`);
  assert.equal(unauthenticated.status, 401);

  const crossOrigin = await fetch(`${baseUrl}/api/admin/login`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://attacker.example" },
    body: JSON.stringify({ username: "test-admin", password: "this-is-a-test-password" }),
  });
  assert.equal(crossOrigin.status, 403);

  const login = await fetch(`${baseUrl}/api/admin/login`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: "http://localhost:4242" },
    body: JSON.stringify({ username: "test-admin", password: "this-is-a-test-password" }),
  });
  assert.equal(login.status, 200);
  const cookie = login.headers.get("set-cookie").split(";")[0];

  const dashboard = await fetch(`${baseUrl}/api/admin/dashboard`, { headers: { cookie } });
  assert.equal(dashboard.status, 200);
  assert.deepEqual(await dashboard.json(), { influencers: [], commissions: [] });
});

test("paid commissions are idempotent and can be marked paid once", () => {
  const influencer = affiliateStore.createInfluencer({
    id: "influencer-test",
    name: "Test Creator",
    code: "TESTCREATOR",
    promotion_code_id: "promo_test",
    coupon_id: "coupon_test",
    discount_percent: 15,
    commission_percent: 10,
    max_redemptions: null,
    created_at: new Date().toISOString(),
  });
  assert.equal(influencer.active, 1);

  const commission = {
    stripe_session_id: "cs_test_unique",
    influencer_id: influencer.id,
    currency: "usd",
    subtotal_amount: 10000,
    discount_amount: 1500,
    commission_base: 8500,
    commission_amount: 850,
    created_at: new Date().toISOString(),
  };
  assert.equal(affiliateStore.saveCommission(commission), true);
  assert.equal(affiliateStore.saveCommission(commission), false);
  assert.equal(affiliateStore.listInfluencers()[0].redemption_count, 1);

  const commissionId = affiliateStore.listCommissions()[0].id;
  assert.equal(affiliateStore.markCommissionPaid(commissionId), true);
  assert.equal(affiliateStore.markCommissionPaid(commissionId), false);
  assert.equal(affiliateStore.listCommissions()[0].status, "paid");
});

test("creator-code validation rejects inactive codes before contacting Stripe", async () => {
  const influencer = affiliateStore.createInfluencer({
    id: "inactive-test",
    name: "Inactive Creator",
    code: "INACTIVE",
    promotion_code_id: "promo_inactive",
    coupon_id: "coupon_inactive",
    discount_percent: 10,
    commission_percent: 10,
    max_redemptions: null,
    created_at: new Date().toISOString(),
  });
  affiliateStore.setInfluencerInactive(influencer.id);

  const response = await fetch(`${baseUrl}/api/influencer-codes/validate`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code: "INACTIVE" }),
  });
  assert.equal(response.status, 404);
});

test("signed paid-checkout webhooks create idempotent creator commissions", async () => {
  const stripeSecret = "sk_test_fake_affiliate_key";
  const webhookSecret = "whsec_test_affiliate_secret";
  process.env.STRIPE_SECRET_KEY = stripeSecret;
  process.env.STRIPE_WEBHOOK_SECRET = webhookSecret;

  const influencer = affiliateStore.createInfluencer({
    id: "webhook-creator",
    name: "Webhook Creator",
    code: "WEBHOOK",
    promotion_code_id: "promo_webhook",
    coupon_id: "coupon_webhook",
    discount_percent: 15,
    commission_percent: 10,
    max_redemptions: null,
    created_at: new Date().toISOString(),
  });
  const stripe = new (await import("stripe")).default(stripeSecret);
  const payload = JSON.stringify({
    id: "evt_test_affiliate",
    object: "event",
    created: Math.floor(Date.now() / 1000),
    data: {
      object: {
        id: "cs_test_affiliate",
        object: "checkout.session",
        payment_status: "paid",
        metadata: { affiliate_id: influencer.id, affiliate_code: influencer.code },
        currency: "usd",
        amount_subtotal: 10000,
        total_details: { amount_discount: 1500 },
      },
    },
    livemode: false,
    pending_webhooks: 1,
    type: "checkout.session.completed",
  });
  const signature = stripe.webhooks.generateTestHeaderString({ payload, secret: webhookSecret });

  const deliverWebhook = () => fetch(`${baseUrl}/api/stripe/webhook`, {
    method: "POST",
    headers: { "content-type": "application/json", "stripe-signature": signature },
    body: payload,
  });
  assert.equal((await deliverWebhook()).status, 200);
  assert.equal((await deliverWebhook()).status, 200);

  const commissions = affiliateStore.listCommissions();
  const webhookCommission = commissions.find((commission) => commission.stripe_session_id === "cs_test_affiliate");
  assert.equal(webhookCommission.commission_base, 8500);
  assert.equal(webhookCommission.commission_amount, 850);
  assert.equal(affiliateStore.getInfluencerById(influencer.id).redemption_count, 1);
});
