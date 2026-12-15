# PER4MANCE launch and growth strategy

## Brand foundation

**Working position:** coffee and protein, brought together for a more considered daily ritual.

**Audience hypothesis:** time-conscious founders, operators, and active professionals who already drink coffee and value a straightforward routine. Validate this with interviews and early orders; do not assume everyone in the audience wants the same tone, formula, or benefit.

**Brand principles:** coffee-first taste; transparent formula and label; restrained, performance-oriented design; no unsupported productivity, health, or athletic promises.

**Products:** Original, Mocha, and Vanilla are concept directions. Do not buy inventory, advertise nutrition facts, or make product-specific performance claims until formula, taste, quality, price, and fulfillment are verified.

## Growth approach

Use the product pages, coffee + protein explainer, factual FAQ, and brand-facts page as an evergreen conversion base. Add new articles or social content when they answer a real customer question, show the product credibly, or build a relationship—not simply to hit a publishing quota.

### Acquisition

- **Organic search:** optimize the existing product/category pages; earn links and mentions through genuine press, retailer, expert, and creator relationships. Follow [SEO_GEO_PLAN.md](./SEO_GEO_PLAN.md).
- **Creator partnerships:** start with a small group of well-matched creators; negotiate clear deliverables, usage rights, timing, disclosure, code terms, and measurement. Use the private admin to create and track codes.
- **Owned social:** show product development honestly—taste testing, sourcing decisions, packaging decisions, and the people behind the brand—only when real and cleared to share.
- **Paid search/social:** wait until product/offer pages, inventory, customer support, attribution, and unit economics are verified. Treat paid tests as an experiment, not evidence of product-market fit.
- **Email:** collect marketing consent explicitly. Use service emails for orders and a separate, optional marketing signup with clear unsubscribe.

### Conversion and retention

1. Show final price, serving count, ingredients, allergens, caffeine, nutrition, directions, shipping, returns, and support before checkout.
2. Make flavor choice and checkout simple; test mobile layouts and accessibility.
3. Use real product photography and truthful customer feedback with consent.
4. Compare first-order and repeat purchase economics before launching subscriptions or replenishment reminders.
5. Review support questions, returns, taste feedback, and refunds weekly; fix the product or page before increasing spend.

## 90-day operating sequence

### Days 1–30: validate the offer

- Interview 10–15 target buyers about current coffee/protein routines, taste expectations, price sensitivity, and purchase objections.
- Finalize product format, formula, sensory prototypes, label review, quality testing, supplier quotes, and minimum viable production economics.
- Confirm brand/domain ownership, legal entity, trademark review, privacy/terms/returns policies, fulfillment footprint, and support owner.
- Test five-second message comprehension and three-flavor preference with concept material clearly labeled as concept.
- Build a contribution-margin model before setting final creator discounts or commission.

### Days 31–60: controlled pre-launch

- Approve one production-ready formula and final label for each intended SKU.
- Test packaging, shelf life, shipping durability, inventory records, Stripe Checkout, webhook/reconciliation, and customer emails.
- Invite a small, disclosed creator pilot with limited redemption caps and written terms.
- Publish verified pages and submit the sitemap after the final domain and catalog are live.
- Capture baseline search, email, conversion, and support data.

### Days 61–90: learn before scaling

- Review creator-code sales, discount cost, commission cost, contribution margin, refund rate, and repeat intent.
- Run one test at a time: landing-page message, flavor ordering, offer, or creator brief.
- Ask buyers for honest feedback; do not condition gifts or payments on a positive review.
- Expand only the channels and creator profiles that produce healthy incremental contribution and a good customer experience.

## Metrics and decision rules

Track net revenue, average order value, gross margin, contribution margin after payment/shipping/discount/commission, conversion by landing page, creator-code use, repeat purchase, refunds, and support contacts per order. Define targets after supplier and fulfillment quotes; avoid arbitrary industry benchmarks.

For each offer calculate:

`contribution per order = net product revenue − product cost − packaging/fulfillment − shipping subsidy − payment fees − discounts − creator commission − expected returns/support cost`

Never set a discount and commission independently of the margin. Review stacked offers, tax/shipping treatment, attribution window, returns, fraud, coupon leakage, and payout terms with finance/legal owners.

## Research and compliance guardrails

- Validate audience and demand rather than treating “high-performing male” as a complete segment definition.
- Do not imply caffeine/protein can replace sleep, meals, medical care, or training.
- Use only substantiated, approved claims and current product labels.
- Label paid, gifted, affiliate, and other material creator relationships clearly in each relevant post.
- Obtain permission for creator content, name, likeness, and paid usage; define term, platforms, edits, and whitelisting.
- Keep personal data minimal and restrict access to order/creator records.
- No marketing system should fabricate scarcity, reviews, customer testimonials, or stock status.

## Discount codes and social gifting strategy

Use the built-in influencer/admin code system (Stripe-backed promotion codes) for all public codes so usage, discounts, and attribution are trackable. Do not distribute untracked coupon links outside this system.

### Code types (recommended)
- **Creator/affiliate codes:** discount percent set per partner plus optional commission; create in `/admin` with caps and active/inactive controls.
- **Social gift codes:** short-lived, capped codes gifted on our own social channels (giveaways, comment-to-enter, story drops). Treat as marketing spend: set discount percent, max redemptions, and deactivate in admin when the campaign ends.
- **Service recovery codes:** limited, manual codes for support issues only; log reason and owner.

### How we gift codes on social media (playbook)
- **Channels:** Instagram/Facebook Stories and posts, X, bio links, and opted-in email. Always link to the real Shop/product page.
- **Messaging:** state discount clearly (example: "10% off with code PER4MANCE10"), state real limits (example: "first 50 redemptions"), and avoid fake urgency. If limited, the cap must be real.
- **Issuance:** create the code in `/admin` before posting. Use brand-safe codes. Set `max redemptions` for giveaways.
- **Rules:** follow system behavior (no assumed stacking unless enabled and margin-safe). Disclose sponsored/partner content when required.
- **Tracking:** review redemptions in admin/Stripe, compute discount cost and contribution margin per campaign, and retire leaking or poor-performing codes.

### Guardrails
- Never set discounts or commissions without margin checks (payment fees, fulfillment/shipping impact, discount, commission, expected returns/support).
- No fabricated scarcity or fake testimonials.
- Marketing opt-in must be separate from checkout; giveaways must not auto-enroll without consent.
- Keep a simple log: code, channel, post date, cap, discount percent, owner, outcomes.
