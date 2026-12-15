# PER4MANCE SEO + GEO plan

**GEO here means both Generative Engine Optimization and geographic search readiness.** The site has a crawlable, product-led foundation; it does not promise organic rankings or AI citations. A blog is optional, but useful product facts, real customer experience, external trust, and a technically sound site are not.

## Strategy: build durable pages, not a content treadmill

Prioritize pages that answer purchase questions and distinguish the three blends. Maintain them when the product changes instead of publishing thin articles just to target keywords.

| Page | Primary intent | Main search language | Proof needed before launch |
| --- | --- | --- | --- |
| `/coffee-protein/` | Understand the product category | coffee protein blend, coffee and protein | Final product format, intended use, verified product details |
| `/products/original/` | Evaluate the everyday flavor | original coffee protein blend | Final flavor profile, ingredients, nutrition, price, availability |
| `/products/mocha/` | Compare the richer flavor | mocha coffee protein blend | Final flavor profile, ingredient/allergen statement, nutrition |
| `/products/vanilla/` | Compare the smoother flavor | vanilla coffee protein blend | Final flavor profile, ingredient/allergen statement, nutrition |
| `/faq/` | Resolve objections safely | protein coffee ingredients, caffeine, allergens, preparation | Final label, validated instructions, approved shipping/returns |
| `/about/` and `/brand-facts/` | Establish who the brand is | PER4MANCE coffee protein | Verified company, contact, launch and distribution facts |

Use phrases naturally in page titles, H1s, introductions, product names, image alt text, and relevant internal links. Do not target “high protein,” “low sugar,” “clean,” “energy,” “focus,” “muscle,” “weight loss,” or medical/fitness outcomes until the final formulation and evidence support the exact statement.

## Technical foundation already in `web/`

- Unique title, meta description, canonical, Open Graph fields, internal links, and descriptive headings on the new landing pages.
- Organization, WebSite, Product, AboutPage, WebPage, and FAQPage structured data, limited to visible and supportable facts.
- `robots.txt`, `sitemap.xml`, and readable, server-rendered HTML.
- Product URLs use stable paths under `/products/`.
- The affiliate/admin page is disallowed in `robots.txt` and marked `noindex`.

Before deploying:

1. Confirm the production domain. The current canonical, Open Graph, structured-data, sitemap, and robots URLs use `https://per4mance.co`. Replace them everywhere if that is not the final owned domain. Use HTTPS and one preferred host.
2. Deploy the contents of `web/` at the site root, not under `/web/`.
3. Check every page, canonical, internal link, structured-data object, and mobile layout in a production build.
4. Validate JSON-LD with Schema.org's validator and Google Rich Results Test. Structured data does not guarantee a rich result.
5. Register the domain in Google Search Console and Bing Webmaster Tools, submit `/sitemap.xml`, and review index coverage and crawl errors.
6. Make a production `Organization` entity accurate: legal/public brand name, logo, support contacts, social profiles, and sameAs links only when verified.
7. Add Product `Offer` data, final price, currency, availability, shipping, returns, and Merchant Center feed only when the online offer is real and the values match Checkout.
8. Add real alt text to final product photography; do not describe draft CSS package renders as photographs.

## GEO: answer engines and generative search

`/brand-facts/` and `/faq/` are concise, crawlable references intended to make official facts easy to quote accurately. Improve them by:

- Keeping statements short, direct, dated when status can change, and consistent with product labels and customer support.
- Naming the brand and category plainly instead of relying on slogans, and linking facts to the relevant product page.
- Publishing verifiable source material: final labels, test methods, quality documentation, and named experts only with permission and substantiation.
- Keeping structured data consistent with visible page copy; never add invisible keyword or schema claims.
- Requesting accurate retailer, creator, and press references that link to the real product and official fact pages. Do not buy links or require a specific review opinion.
- Reviewing AI/search answers periodically for incorrect nutrition, ingredients, stock, price, or availability, then fix the authoritative source page.

Schema markup and an `llms.txt` file are not ranking guarantees. Do not create large volumes of near-duplicate Q&A pages to manufacture machine-readable text.

## Geographic SEO (local and regional search)

PER4MANCE has no confirmed physical store, office address, or final shipping footprint. Do **not** publish city pages, local business schema, “near me” pages, or location-specific availability claims yet.

When a real service area is confirmed, publish a location page only if it helps a customer there—for example, actual delivery options, a stocked retailer, local pickup, or a specific regional service. Each page must have original, verifiable information and a genuine route to purchase. Do not clone one page across hundreds of cities or claim storefronts that do not exist. See [GEO page qualification checklist](./GEO_PAGE_TEMPLATE.md).

## Measurement that maps to sales

Track branded and non-branded organic impressions, clicks, qualified landing sessions, product-page engagement, add-to-bag rate, checkout starts, paid conversion, revenue by landing page, assisted conversions, and Search Console index coverage. Establish a baseline after launch; compare by query intent and page, not traffic alone.

Organic results take time and depend on product-market fit, competition, site quality, reputation, links/citations, and actual fulfillment. No document, page count, keyword density, or schema block can promise traffic or sales without publishing and supporting a real offer.
