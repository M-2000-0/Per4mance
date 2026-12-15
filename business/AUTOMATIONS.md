# PER4MANCE — automation plan

This is a launch-planning checklist, not a claim that the workflows below are already connected. Start with the marked launch-critical flows; add marketing automation only after consent, copy, and data retention are reviewed.

## Launch-critical

| Workflow | Trigger | Action | Systems / notes |
| --- | --- | --- | --- |
| Paid order confirmation | Stripe sends `checkout.session.completed` and payment is confirmed | Create the order record; send receipt/order confirmation; pass the order to the fulfillment queue | Stripe webhook → order store → transactional email / 3PL. Verify webhook signatures and make processing idempotent. Do not rely on the browser success redirect as proof of payment. |
| Fulfillment handoff | A paid order is created | Send SKU, quantity, shipping address, and shipping method to the fulfillment system; record its order ID | Validate address and inventory, avoid duplicate shipment creation, and surface failed handoffs for human review. |
| Shipping updates | A fulfillment provider creates or updates tracking | Attach tracking to the order and email the customer | Use the provider's signed webhook where available; handle delayed and duplicate events. |
| Refund / cancellation sync | Stripe refund, dispute, or an authorized cancellation occurs | Update order status, notify support, and reconcile inventory where appropriate | Stripe events plus fulfillment status; never promise a cancellation after dispatch without checking the provider. |
| Inventory threshold alert | Sellable stock drops below an agreed SKU threshold | Notify the operator and pause or mark unavailable SKUs when stock reaches zero | Source of truth should be the inventory / fulfillment system, not a browser cart. |
| Checkout failure visibility | Stripe webhook delivery or checkout creation errors repeat | Notify the operator with event ID and a safe diagnostic summary | Keep secrets, full payment data, and unnecessary customer PII out of alerts and logs. |
| Daily reconciliation | Once daily | Compare paid Stripe sessions/refunds with orders and fulfillment status; report mismatches | Retain a human-readable exception list and define who resolves it. |
| Creator commission ledger | A signed `checkout.session.completed` or `checkout.session.async_payment_succeeded` webhook confirms payment for a Checkout Session with an affiliate ID | Record the paid session, discount, net product subtotal, commission rate, and commission amount once | The SQLite ledger deduplicates by Checkout Session ID. Commission excludes shipping and tax and is calculated after discounts. Creator settlement is manual; refunds/chargebacks require reconciliation. |

## Customer lifecycle (after consent and legal review)

- **Welcome:** after a customer explicitly opts into marketing, send a short brand introduction and a clear preference/unsubscribe link.
- **Cart reminder:** only after a privacy/consent review and a deliberate collection policy. Do not infer consent from starting checkout; keep reminder frequency limited.
- **Post-purchase:** send preparation guidance that matches the final tested label, then request feedback after delivery. Separate service messages from promotional content.
- **Replenishment:** test a single reminder interval against the verified servings-per-bag and expected usage. Offer preferences and opt-out; do not make health or performance guarantees.
- **Back in stock:** allow an explicit notification signup per product and automatically expire old requests.
- **Support triage:** route order, delivery, ingredient, and product-quality messages to the right queue. Escalate allergy, adverse-event, and safety messages to a trained human promptly; do not auto-diagnose.

## Data, safety, and ownership

1. Assign an owner and an escalation path for every workflow.
2. Minimize collected fields; restrict access to order and customer data; set retention periods.
3. Use signed webhooks, idempotency keys, retries with backoff, dead-letter visibility, and event audit IDs.
4. Test duplicates, out-of-order events, refunds, partial fulfillment, and provider downtime before launch.
5. Keep marketing consent evidence and unsubscribe state synchronized across platforms.
6. Publish and review shipping, refund, privacy, terms, and contact policies before accepting payments.
7. Keep payment-card handling inside Stripe Checkout; never store raw card details.

## Suggested rollout

1. **MVP:** Stripe Checkout + signed payment webhook + order store + fulfillment handoff + confirmation and shipping emails.
2. **Operations:** low-stock alerts, refunds/disputes handling, daily reconciliation, and failure notifications.
3. **Retention:** consent-based welcome, post-purchase education, feedback, and replenishment experiments.

## Current implementation boundary

The storefront creates server-side Stripe Checkout Sessions for three allowlisted product keys, supports admin-created influencer promotion codes, and records attributed paid commissions through a signed Stripe webhook. It does **not** create general order records, integrate a fulfillment provider, send emails, or automatically reconcile refunds/chargebacks. Add those pieces before treating the checkout redirect as a complete order-management system.

The private `/admin` creator console and website influencer-code input are part of the application in `web/`. This operations document, supplier research, and marketing plans are in the internal `business/` folder and should not be deployed as public pages.
