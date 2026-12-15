# PER4MANCE storefront

A dark, editorial storefront concept for a coffee + protein brand. Built with vanilla HTML, CSS, and JavaScript, with a small Express server for Stripe Checkout.

## Run locally

1. From the repository root, enter `web/`.
2. Install Node.js 20 or newer and run `npm install`.
3. Copy `.env.example` to `.env` inside `web/`.
4. Add a Stripe test secret key and three Stripe **Price IDs** to `.env`.
5. Run `npm start` and open `http://localhost:4242`.

The app stays in a clear not-configured state until valid Stripe prices and a secret key are supplied. Create three one-time USD Prices in Stripe for Original, Mocha, and Vanilla, then map their IDs to the matching variables in `.env`. The displayed sample prices are planning placeholders and must match the final Stripe catalog before launch.

## Influencer codes and commission tracking

1. Configure `ADMIN_USERNAME`, a unique `ADMIN_PASSWORD` of at least 16 characters, and a random `ADMIN_SESSION_SECRET` of at least 32 characters. Do not commit `.env`; use HTTPS and a secure secrets manager in production.
2. Set `AFFILIATE_DB_PATH` to a persistent SQLite file **outside the static web root**. The example uses a sibling `per4mance-data` directory. Back up this database.
3. Configure the Stripe webhook endpoint `https://your-domain/api/stripe/webhook` for `checkout.session.completed` and `checkout.session.async_payment_succeeded`; copy its signing secret to `STRIPE_WEBHOOK_SECRET`.
4. Visit `/admin`, sign in, and create a creator offer with a unique code, follower discount, commission rate, and optional redemption cap.
5. Customers apply creator codes in the shopping bag. Stripe creates the coupon and promotion code; the server applies the matching promotion code to Checkout.

Paid Checkout webhooks create idempotent commission records. Commission is calculated on product subtotal after discounts, before shipping and tax. The admin can review attributed sales and mark pending commissions paid after settling with creators manually. Refunds and chargebacks need manual commission reconciliation. No creator payout is initiated by the app.

Keep the database on persistent storage. This SQLite setup is intended for a single app instance; use a shared managed database before scaling across multiple instances. A missing or invalid Stripe/admin configuration fails closed rather than exposing code management.

## Checkout and launch readiness

The browser sends product keys and quantities only. The server validates the allowlisted products and quantities, then creates the Checkout Session from server-configured Stripe Price IDs. Card data is handled by Stripe Checkout. Use HTTPS and the live Stripe key only after testing the complete order flow.

The success URL is a customer-facing redirect, not proof of payment. The signed webhook currently records influencer-attributed paid orders only; it does not create general order records, integrate fulfillment, send order emails, or automate inventory/refund reconciliation.

Other launch blockers include final formula and nutrition facts, tested preparation directions, approved packaging and labeling, shipping/refund/privacy/terms policies, customer support ownership, and verified claims. See the [business operations folder](../business/) for the SEO/GEO plan, marketing strategy, supplier shortlist, automation plan, and influencer outreach templates.

## Organic search pages

The static site includes product concept pages, a coffee + protein landing page, an FAQ, an About page, and a factual brand reference page. It also includes canonical metadata, structured data, `robots.txt`, and `sitemap.xml`. The sitemap currently uses `https://per4mance.co`; confirm that this is the final canonical domain and update every canonical, Open Graph, JSON-LD, `robots.txt`, and sitemap URL if it changes.

The SEO pages intentionally avoid invented nutrition, ingredient, product-availability, or health claims. Before launch, replace planning copy and prices with label-verified facts and provide shipping, return, privacy, and contact policies. Draft legal pages for privacy, terms, shipping, and returns now exist under `web/privacy/`, `web/terms/`, `web/shipping/`, and `web/returns/`; they still require legal review. Search visibility and AI citations are not guaranteed by structured data or page count alone.

Do not make `/web` the production URL path: deploy the contents of `web/` as the site root so product URLs, metadata, assets, and sitemap resolve correctly. The `business/` folder contains internal operating documents and should not be published as a public site.
