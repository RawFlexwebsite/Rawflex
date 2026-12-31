# RAWFLEX storefront upgrade — staging and release guide

## Customer experience
- Four style collections: Gym Tees, Streetwear, Graphic Tees, Acid Wash. All active products remain accessible via Shop All even if not mapped. Products may belong to more than one style without duplicating records.
- New Drops sorts by first publication; existing active products use their creation date as a historical approximation. Best Sellers uses paid and delivered order-item quantities; without sales the section is Featured (admin-featured products only).
- Men / Women appear when applicable products exist. Explicit unisex products appear in both. Unknown audience is not guessed.
- One product detail flow for selecting in-stock sizes, price and checkout; pricing and filters use catalog inventory.
- Approved reviews only; no invented ratings. A structured size table is displayed only when real measurements are configured.

## Staging first (do not run SQL on production yet)
1. Make a database backup. Use a separate Supabase staging project with representative non-sensitive test data. Use staging/test credentials for Firebase, Cloudinary and payment providers; never commit credentials. Keep payment test mode and avoid customer notifications.
2. Confirm the existing schema and size-chart migration are present. If missing, review/apply the repository's existing size chart migration on staging before this migration. Confirm tables `categories`, `products`, `settings` and `size_charts` exist in staging.
3. Execute `migrate-storefront-collections.sql` in the staging SQL editor. It adds metadata, backfills first-publication dates and adds a trigger. No destructive delete/rename, product ID change, or order/payment-table modification.
4. Build this branch against staging environment variables. No changes to production until reviewed.
5. In admin, edit categories to select style and ordering, then assign audience and additional styles as needed to existing products. Verify every active product is in Shop All and every desired collection contains its expected products. In particular recheck legacy category IDs whose names were reused. Never create duplicate products to place them into multiple collections.
6. In Admin > Homepage Sections, use up/down to order sections. Default: Shop by Collection, New Drops, Shop Men/Women (when populated), Best Sellers/Featured and lookbook, brand promo. Hero and trust strip remain at top. Review hero images, text and CTA destinations through existing banner controls. Use /shop?style=gym, /shop?style=streetwear, /shop?style=graphic, /shop?style=acid-wash, /shop?drop=latest, /shop?drop=best, or /shop as appropriate.
7. In Admin > Size Charts, add actual garment measurements according to the form instructions. Verify against a measured garment; do not infer from typical T-shirt sizes. Existing chart image is retained.
8. Review verified shipping and return settings, product prices, and approved reviews. Validate all links.

## Acceptance checks
- Desktop and mobile navigation, hero, 2-column mobile and 4-column desktop grids, empty filters, sort, price/size/color filters, links and browser back/forward.
- Compare product IDs and inventory before/after migration; multi-collection assignments do not create duplicates.
- Open product detail with no size selected; choose each available size; verify correct price and stock; test add-to-cart, checkout and order in payment test mode only.
- Verify zero approved reviews says no reviews yet, and genuine approved ratings/counts match both product detail and review section.
- Verify real sales rank and featured fallback. Verify size chart and policies match owner-approved data.
- Check admin authentication, product edits, category edits, homepage ordering, and persisted measurements.

## Release
Review branch/PR, approve staging UI and end-to-end tests first. Only after explicit release approval, back up production, apply the reviewed migration before deploying the approved revision, then smoke-test read-only storefront and admin. If application rollback is needed, redeploy the previous app revision; additive metadata can remain unless a separately reviewed database rollback is needed. Do not automatically merge the draft PR or run the production migration.

## Local verification
From repository root:
```sh
npm ci
npx next typegen
npx tsc --noEmit
node --experimental-strip-types --test tests/catalog.test.mjs
NEXT_TELEMETRY_DISABLED=1 npm run build -- --experimental-build-mode compile
```
Use a Node version supporting TypeScript type stripping. Compile mode verifies production compilation, not live database integration; use staging for the full build, visual inspection and integration checks.
