# Brixton Power — Progress Log

## Phase 01 | Repository and local setup

- **Status:** Completed
- **Project root:** `D:\all c\Desktop\brixtonpower`
- **Build kit root:** `D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower`
- **Date:** 2026-12-26

### Recorded Environment

- OS: Windows (PowerShell)
- Node.js: `v22.20.0`
- npm: `10.9.3` (no `pnpm` or `yarn` installed)
- Frontend: existing Next.js `16.5.3` (App Router, JavaScript, `src/`, Tailwind CSS `4.3.3` via `@tailwindcss/turbopack`, ESLint `10.17.0` with `eslint-config-next@16.5.3`) preserved without re-scaffolding or overwriting lockfiles
- Backend: Express `^5.3.0` JavaScript ESM service (`"type": "module"`)
- Local ports: frontend `3000`, backend `5000`
- Deferred: database connection and real email transport

### Scope Completed

- Inspected existing `frontend/` app, `backend/` (initially empty), build kit (`AGENTS.md`, `docs/Architecture.md`, `docs/Decisions.md`, `README.md`, `verify.mjs`, `prompts/01-foundation.md`).
- Added root `.gitignore` excluding private/reference folders (`reference/`, `fixtures/`, `artifacts/`, `build-kit/`), build outputs, and `.env` files while keeping `!.env.example`.
- Added root `README.md` with project paths, toolchain versions, ports, environment setup, and exact Windows PowerShell commands.
- Scaffolded `backend/` with minimal dependency (`express@^5.3.0`), importable `createApp` / `app` in `src/app.js`, standalone listener in `src/server.js`, port/limit parsing in `src/config/env.js`, JSON and URL-encoded body limits, `GET /api/v1/health`, structured JSON `404`/`400`/`413`/`500` responses without stack traces, `.env.example`, local `.env` (gitignored), `.gitignore`, and unit tests in `tests/unit/health.test.js` using built-in `node:test`.
- Configured `frontend/.env.example`, local `frontend/.env.local` (gitignored), and updated `frontend/.gitignore` to allow `.env.example`.
- Replaced starter UI in `frontend/src/app/layout.js` and `frontend/src/app/page.js` with a neutral Phase 01 foundation preview page (no stock imagery, fake stats, or broken links).
- Fixed `frontend` ESLint execution by installing `typescript` (`<6.1.0`, resolved `6.0.3`) as a `devDependency` only to satisfy `eslint-config-next@16.5.3`'s unconditional top-level `require("typescript-eslint")` import (and `typescript-eslint`'s rejection of TS 7.0). Application source remains 100% JavaScript with no `tsconfig.json`.

### Files Created / Modified

- Created: `.gitignore`
- Created: `README.md`
- Created: `PROGRESS.md`
- Created: `backend/package.json`
- Created: `backend/package-lock.json`
- Created: `backend/.gitignore`
- Created: `backend/.env.example`
- Created: `backend/.env` (ignored by Git)
- Created: `backend/src/config/env.js`
- Created: `backend/src/app.js`
- Created: `backend/src/server.js`
- Created: `backend/tests/unit/health.test.js`
- Modified: `frontend/.gitignore` (added `!.env.example`)
- Created: `frontend/.env.example`
- Created: `frontend/.env.local` (ignored by Git)
- Modified: `frontend/package.json` (added `"typescript": "<6.1.0"` to `devDependencies`)
- Modified: `frontend/package-lock.json`
- Modified: `frontend/src/app/layout.js`
- Modified: `frontend/src/app/page.js`

### Exact Windows PowerShell Commands & Verified Outcomes

1. **Node & npm versions**
   ```powershell
   node -v; npm -v
   ```
   Outcome: `v22.20.0`, `10.9.3` (exit `0`).

2. **Build kit verification**
   ```powershell
   node "D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\verify.mjs"
   ```
   Outcome: exit `0` — `Kit verified. 50 cards, 44 detail texts, 24 image matches, 8 categories, 3 slides, 56 screenshots, 150 assets, 18 prompts.`

3. **Backend dependency install**
   ```powershell
   Set-Location "D:\all c\Desktop\brixtonpower\backend"; npm install express
   ```
   Outcome: exit `0` — added 65 packages, 0 vulnerabilities (`express@^5.3.0`).

4. **Backend lint**
   ```powershell
   Set-Location "D:\all c\Desktop\brixtonpower\backend"; npm run lint
   ```
   Outcome: exit `0` — `node --check` passed on `src/app.js`, `src/server.js`, `src/config/env.js`, and `tests/unit/health.test.js`.

5. **Backend test**
   ```powershell
   Set-Location "D:\all c\Desktop\brixtonpower\backend"; npm test
   ```
   Outcome: exit `0` — 4/4 tests passed (`node --test "tests/**/*.test.js"`):
   - `returns ok status from GET /api/v1/health`
   - `returns 404 JSON for unknown routes`
   - `rejects oversized JSON payloads with 413`
   - `rejects malformed JSON payloads with 400`
   (Note: initial `node --test tests` failed with `MODULE_NOT_FOUND` on Node `v22.20.0`; updated script to `node --test "tests/**/*.test.js"`.)

6. **Frontend ESLint dependency pin**
   ```powershell
   Set-Location "D:\all c\Desktop\brixtonpower\frontend"; npm install --save-dev "typescript@<6.1.0"
   ```
   Outcome: exit `0` — resolved `typescript 6.0.3` as `devDependency` only (`tsconfig.json` does not exist).
   (Initial `npm run lint` failed with `Cannot find module 'typescript'`; unpinned install pulled TS 7.0 which `typescript-eslint` rejects; pinning `<6.1.0` matches `eslint-config-next@16.5.3`'s peer range.)

7. **Frontend lint**
   ```powershell
   Set-Location "D:\all c\Desktop\brixtonpower\frontend"; npm run lint
   ```
   Outcome: exit `0` — no errors or warnings.

8. **Frontend production build**
   ```powershell
   Set-Location "D:\all c\Desktop\brixtonpower\frontend"; npm run build
   ```
   Outcome: exit `0` — `Next.js 16.5.3 (Turbopack)` compiled successfully; static routes `/` and `/_not-found` prerendered; `tsconfig exists: False`.

9. **Start both servers (separate terminals)**
   ```powershell
   Set-Location "D:\all c\Desktop\brixtonpower\backend"; npm start
   Set-Location "D:\all c\Desktop\brixtonpower\frontend"; npm run dev
   ```
   Outcome: backend listening on `http://localhost:5000`; frontend ready on `http://localhost:3000` (Note: Next.js dev logged a slow filesystem advisory for `D:\all c\Desktop\brixtonpower\frontend\.next\dev`).

10. **Live HTTP verification**
    ```powershell
    $fe = Invoke-WebRequest -Uri "http://localhost:3000" -UseBasicParsing; Write-Output "FRONTEND_STATUS: $($fe.StatusCode)"; Write-Output "FRONTEND_HAS_TITLE: $($fe.Content -match 'Brixton Power')"; $be = Invoke-WebRequest -Uri "http://localhost:5000/api/v1/health" -UseBasicParsing; Write-Output "BACKEND_STATUS: $($be.StatusCode)"; Write-Output "BACKEND_BODY: $($be.Content)"
    ```
    Outcome: exit `0`:
    - `FRONTEND_STATUS: 200`
    - `FRONTEND_HAS_TITLE: True`
    - `BACKEND_STATUS: 200`
    - `BACKEND_BODY: {"data":{"status":"ok","service":"brixton-power-backend","timestamp":"2026-12-26T13:03:28.486Z"}}`

    Both background server processes were stopped cleanly after verification.

### Open Issues & Notes

- Root directory is not yet a Git repository (`No .git in root`).
- `frontend/node_modules` keeps `typescript 6.0.3` as a devDependency purely for `eslint-config-next@16.5.3`'s transitive `typescript-eslint` import. Remove only if upgrading to a JS-only ESLint config.
- Visual/responsive screenshot checks are not applicable yet because Phase 01 renders a neutral preview page only.
- `next dev` emitted a slow filesystem notice (511ms benchmark); non-blocking for local work.

### Outstanding Decisions (from `docs/Decisions.md`)

- Whether staff need an admin panel/CMS for products, blogs, media, and enquiries, or whether developer-managed content is sufficient.
- Database choice (default provisional MongoDB with Mongoose vs MySQL) and hosting provider.
- Whether to keep the current homepage without a visible menu or use the inner-page header on the homepage too.
- Signed-off product list, category assignments, and redirects (including Auto Parts returning Electric Terminals, `Brass Terminsal` spelling, `Fastners`, `Enginerring`, and extra archive records).
- Original uploads/individual media, variant photos, banners, and missing HTML descriptions for Flange Nuts, Stoppers, Sprinkler Parts, Hose Connectors, Gas Valves, and Rings.
- Approved marketing claims (including `60+`), certificates, team details, font licensing, legal/privacy copy, business contact details, WhatsApp, video, social URLs, and enquiry retention policy.
- Staging/production environments, owner-controlled destination mailbox, sender domain, DNS access, and database backup plan.
- Acceptance criteria for desktop and responsive screens (no mobile screenshots were supplied).

### Next Step

- Phase 02 (`D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\prompts\02-content.md`). Stop after Phase 01.

---

## Phase 02 | Prepare the catalogue and asset adapter

- **Status:** Completed
- **Date:** 2026-12-26

### Scope Completed

- Read `fixtures/categories.json`, `fixtures/hero.json`, `fixtures/pages.json`, `fixtures/products.json`, `reference/Grid.csv`, `reference/Images.csv`, and `reference/Pages.csv` from the private build kit.
- Added heading-driven product parser (`frontend/src/lib/content/parse-product-blocks.js`) that extracts overview paragraphs, common type headings with descriptions, and later list groups by heading/tag (no fixed array indices), handling `grid-047` (`rivets`) when `Common Types` heading is absent and recording unmatched blocks / structural notes.
- Added RFC-4180 CSV parser/serializer (`frontend/src/lib/content/csv.js`).
- Added deterministic preparation script (`frontend/scripts/prepare-catalogue.mjs`, runnable via `npm run prepare:content`) that:
  - Copies only the 27 reviewed assets (3 hero slides -> `frontend/public/media/home/`, 24 matched product images -> `frontend/public/media/products/`) after verifying exact case-sensitive filename match against `reference/Recovered/` and positive integer dimensions from `reference/Images.csv`.
  - Leaves missing assets as `null`, flags all 6 slug-derived names (`provisionalName: true`), omits `sourceBlocks` and local filesystem paths from normalized output, and keeps all records at `status: "draft"`.
  - Writes reviewed media manifest (`frontend/src/lib/content/generated/media-manifest.json`) and normalized preview dataset (`frontend/src/lib/content/generated/catalogue-fixture.json`).
  - Writes private reconciliation CSV (`artifacts/phase-02/reconciliation.csv`, 147 rows: 97 non-grid legacy routes marked `unapproved-not-added` + 50 grid products with review flags) and unmatched blocks report (`artifacts/phase-02/unmatched-blocks-report.json`).
- Built server-only, development-only fixture adapter (`frontend/src/lib/content/fixture-adapter.js`) and selector entrypoint (`frontend/src/lib/content/index.js`) exposing `getSettings`, `getPage`, `getCategories`, `getProducts`, `getProductByPath` (allowlisted `service` / `products` prefixes), `getPosts`, and `getPostBySlug`. Explicitly throws if called in the browser or in `production` (`CONTENT_SOURCE=fixture` forbidden in production).
- Added 9 acceptance tests in `frontend/tests/content-adapter.test.js` covering all Phase 02 checks.
- No new npm dependencies added; application code remains 100% JavaScript with no code comments.

### Files Created / Modified

- Created: `frontend/src/lib/content/parse-product-blocks.js`
- Created: `frontend/src/lib/content/csv.js`
- Created: `frontend/src/lib/content/fixture-adapter.js`
- Created: `frontend/src/lib/content/index.js`
- Created: `frontend/scripts/prepare-catalogue.mjs`
- Created: `frontend/src/lib/content/generated/media-manifest.json`
- Created: `frontend/src/lib/content/generated/catalogue-fixture.json`
- Created: `frontend/public/media/home/` (3 reviewed hero `.webp` files)
- Created: `frontend/public/media/products/` (24 reviewed product `.png` files)
- Created: `frontend/tests/content-adapter.test.js`
- Created: `artifacts/phase-02/reconciliation.csv` (gitignored private artifact)
- Created: `artifacts/phase-02/unmatched-blocks-report.json` (gitignored private artifact)
- Modified: `frontend/package.json` (added `"prepare:content"` and `"test"` scripts)

### Exact Windows PowerShell Commands & Verified Outcomes

1. **Catalogue and media generation**
   ```powershell
   Set-Location "D:\all c\Desktop\brixtonpower\frontend"; npm run prepare:content
   ```
   Outcome: exit `0` — `Prepared 50 products (44 populated, 6 empty), 8 categories, 4 posts, 27 reviewed media files (3 hero, 24 product), 147 reconciliation rows, 0 unmatched blocks.`

2. **Phase 02 acceptance tests**
   ```powershell
   Set-Location "D:\all c\Desktop\brixtonpower\frontend"; npm test
   ```
   Outcome: exit `0` — 9/9 passed (`node --test "tests/**/*.test.js"`):
   - 50 unique product IDs (`grid-001`..`grid-050`), slugs, and trailing-slash `legacyPath`s; no `sourceBlocks` exposed
   - 8 category filters summing to 50 and matching `productCount`
   - 44 populated details and 6 missing (`detailStatus: "Empty"`, `provisionalName: true`, empty overview/types/sections)
   - `Square Nuts` (`/service/square-nuts/`) parses to 4 types with descriptions and 4 sections
   - `Rivets` (`/service/rivets/`, `grid-047`) parses to 4 types and 4 sections despite missing `Common Types` heading
   - 24 matched product images (5 with `featuredImage` + `thumbnail`, 19 `thumbnail` only, 26 `null`), 3 hero files, exact case-sensitive matches on disk, only 27 total files in `public/media/`
   - Prefix allowlist rejects disallowed prefixes, resolves `/products/brass-reducers/` and `/service/square-nuts/`, returns settings/pages/4 posts with no local paths
   - Production guard throws when `nodeEnv === "production"`
   - Unmatched blocks report has `totalUnmatchedBlocks: 0` with `grid-047` recorded as structural variant; reconciliation CSV has 97 non-grid + 50 grid rows, none auto-added to `getProducts()`

3. **Frontend lint & build**
   ```powershell
   Set-Location "D:\all c\Desktop\brixtonpower\frontend"; npm run lint
   Set-Location "D:\all c\Desktop\brixtonpower\frontend"; npm run build
   ```
   Outcome: both exit `0` (zero lint errors/warnings; Next.js `16.5.3` Turbopack build succeeded).

4. **Regression checks (kit + backend)**
   ```powershell
   node "D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\verify.mjs"; Set-Location "D:\all c\Desktop\brixtonpower\backend"; npm run lint; npm test
   ```
   Outcome: exit `0` — kit verified; backend lint passed; backend tests 4/4 passed.

### Unmatched Blocks Report & Reconciliation Summary

- `artifacts/phase-02/unmatched-blocks-report.json`: `totalProducts: 50`, `populatedProducts: 44`, `missingDetailProducts: 6`, `totalUnmatchedBlocks: 0`, `productsWithUnmatchedBlocks: []`, `structuralVariants`: `grid-047` (`rivets`, `/service/rivets/`, note: `missing-common-types-heading`, `typesCount: 4`, `sectionsCount: 4`).
- `artifacts/phase-02/reconciliation.csv`: 147 data rows (97 `non-grid-route` rows marked `unapproved-not-added` + 50 `grid-product` rows marked `draft-unapproved` with review flags for `provisional-name`, `missing-detail-html`, `missing-image`, `no-image-tag`, `thumbnail-only`, `spelling-review`, `category-review`, and `rivets-missing-types-heading`).

### Open Notes & Unverified Items

- Node emitted a non-blocking `MODULE_TYPELESS_PACKAGE_JSON` warning when executing `scripts/prepare-catalogue.mjs` and `tests/content-adapter.test.js` because `frontend/package.json` does not set `"type": "module"`. Left unchanged to avoid altering existing Next.js scaffolding behavior.
- Visual/browser rendering checks are not yet applicable in Phase 02 because no UI pages consume the adapter yet (starts in Phase 03).
- Blog `publishedAt` dates remain `null` and covers remain `null` pending verified source dates and approved media.
- All outstanding business decisions from Phase 01 remain open (`docs/Decisions.md`: CMS vs developer-managed content, MongoDB vs MySQL, hosting/mailbox/DNS, homepage header visibility, signed-off catalogue/category/redirect list, missing HTML for 6 grid items, missing/thumbnail-only product images, marketing claims/certificates/font rights/legal copy, mobile acceptance criteria).

### Next Step

- Phase 03 (`D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\prompts\03-shell.md`). Stop after Phase 02.

---

## Phase 03 | Brand, header, navigation and footer

- **Status:** Completed
- **Date:** 2026-12-27

### Visual Measurements & Typography Decisions

Reference screenshots inspected: `1st.png` (`1900x987`), `11th.png` (`1901x988`), `12th.png` (`1893x977`), `13th.png` (`1895x987`), `14th.png` (`1892x1000`), `20th.png` (`1905x972`), `21st.png` (`1901x985`), and `35th.png` (`1883x985`).

- **Brand palette tokens (`frontend/src/app/globals.css`):** `#D35046` (`--color-brand-red`), `#B93F36` (`--color-brand-red-hover`), `#211E3B` (`--color-brand-navy`), `#696969` (`--color-brand-gray`), `#FBF1EF` (`--color-brand-blush`), `#FFFFFF` (`--color-brand-white`), and `#EAE3E1` (`--color-border-subtle`). Dark-mode override removed so the brand palette always applies.
- **Common container:** `1200px` max-width (`--container-max: 1200px`), horizontal padding `16px` mobile / `24px` `sm` / `32px` `lg` (`.site-container`).
- **Navigation heights:** TopBar `44px` min-height on `md+` with diagonal red wedge (`clip-path: polygon(0 0, 100% 0, calc(100% - 20px) 100%, 0 100%)`) over `#FBF1EF`; MainHeader sticky `72px` mobile / `84px` desktop (`z-40`), bottom border + subtle shadow. `overflow-x: clip` used on `html`/`body` (not `hidden`) to preserve `position: sticky`.
- **Inner banner & contact strip:** InnerBanner `min-h-[240px]` / `sm:min-h-[300px]` / `lg:min-h-[360px]` using a dark `#211E3B` CSS gradient and subtle grid overlay (because `page-banner-1.jpg` is empty in `Images.csv`). ContactStrip `py-14` / `sm:py-16` / `lg:py-24` with subtle CSS dot-map background (because `Map-1.png` is empty in `Images.csv`).
- **Logo usage:** `1.svg` copied to `frontend/public/media/brand/1.svg` (light header and mobile drawer); `2.svg` copied to `frontend/public/media/brand/2.svg` (red footer).
- **Font fallback:** Circular Std is not yet licensed (`docs/Decisions.md`). Configured `Plus Jakarta Sans` via `next/font/google` (`400`, `500`, `600`, `700`, `800`) with geometric system sans-serif fallbacks pending license confirmation.

### Scope Completed

- Enabled `trailingSlash: true` in `frontend/next.config.mjs` to preserve canonical trailing-slash paths.
- Extended `frontend/scripts/prepare-catalogue.mjs` to copy `1.svg` and `2.svg` into `frontend/public/media/brand/` (with exact case check and non-empty check) and expand `settings` in `catalogue-fixture.json` with `logos`, `homeHeaderMode: "minimal"`, `contact` (`emailHref`, `phoneHref`, `whatsappNumber`, `whatsappHref`), `socials` (URLs left `null` pending confirmation), `navigation` (`hasMenu: true` on Products), and `footer` (`aboutText`, `quickLinks`, `categoryOrder`, `copyright`, `contactStrip`). Preserved `media-manifest.json` `totalAssets: 27` (`3` hero + `24` product) and added `brandAssets` (`2` entries); updated `frontend/tests/content-adapter.test.js` accordingly (`29` total files under `public/media/`).
- Built layout and shell components under `frontend/src/components/layout/`: `Icons.js`, `SocialLinks.js`, `TopBar.js`, `ProductMenu.js`, `MobileDrawer.js`, `MainHeader.js`, `Breadcrumbs.js`, `InnerBanner.js`, `ContactStrip.js`, `Footer.js`, `FloatingActions.js`, and `SiteShell.js`.
- Configurable homepage header in `SiteShell.js`: defaults to `minimal` (visual header hidden on `/` matching `1st.png`, with keyboard/screen-reader-accessible fallback `<nav>` revealed on focus), overridable via `NEXT_PUBLIC_HOME_HEADER_MODE="full"` or `?header=full` / `?header=minimal` (inside `<Suspense>`).
- Fixed legacy footer blog link (`/blog/` -> `/blogs/`). Rendered all 8 fixture categories in the footer (`categoryOrder` matching screens 11–12 plus `Brass Auto Parts`).
- Replaced Phase 01 `frontend/src/app/page.js` with `frontend/src/app/(site)/layout.js` (`export const dynamic = "force-dynamic"`) and shell preview routes (`/`, `/products/`, `/aboutus/`, `/blogs/`, `/contactus/`, `/product-category/[slug]/`) so all header/footer destinations return HTTP `200`.
- Stacked `FloatingActions` (`Back-to-Top` above `WhatsApp`) cleanly in a single bottom-right flex container and added `pb-24 sm:pb-12 lg:pb-10` + `pr-14 sm:pr-16` in `Footer.js` after phone screenshot inspection caught WhatsApp overlapping the end of the mobile copyright line at `390px`.

### Files Created / Modified

- Modified: `frontend/next.config.mjs`
- Modified: `frontend/scripts/prepare-catalogue.mjs`
- Modified: `frontend/src/lib/content/generated/catalogue-fixture.json` (regenerated)
- Modified: `frontend/src/lib/content/generated/media-manifest.json` (regenerated)
- Created: `frontend/public/media/brand/1.svg`
- Created: `frontend/public/media/brand/2.svg`
- Modified: `frontend/tests/content-adapter.test.js`
- Modified: `frontend/src/app/globals.css`
- Modified: `frontend/src/app/layout.js`
- Deleted: `frontend/src/app/page.js`
- Created: `frontend/src/components/layout/Icons.js`
- Created: `frontend/src/components/layout/SocialLinks.js`
- Created: `frontend/src/components/layout/TopBar.js`
- Created: `frontend/src/components/layout/ProductMenu.js`
- Created: `frontend/src/components/layout/MobileDrawer.js`
- Created: `frontend/src/components/layout/MainHeader.js`
- Created: `frontend/src/components/layout/Breadcrumbs.js`
- Created: `frontend/src/components/layout/InnerBanner.js`
- Created: `frontend/src/components/layout/ContactStrip.js`
- Created: `frontend/src/components/layout/Footer.js`
- Created: `frontend/src/components/layout/FloatingActions.js`
- Created: `frontend/src/components/layout/SiteShell.js`
- Created: `frontend/src/app/(site)/layout.js`
- Created: `frontend/src/app/(site)/page.js`
- Created: `frontend/src/app/(site)/products/page.js`
- Created: `frontend/src/app/(site)/aboutus/page.js`
- Created: `frontend/src/app/(site)/blogs/page.js`
- Created: `frontend/src/app/(site)/contactus/page.js`
- Created: `frontend/src/app/(site)/product-category/[slug]/page.js`
- Created: `artifacts/phase-03/verify-phase03.mjs` (private QA script)
- Created: `artifacts/phase-03/*.png` (8 screenshots; gitignored private QA evidence)

### Exact Windows PowerShell Commands & Verified Outcomes

1. **Regenerate catalogue & brand SVGs**
   ```powershell
   Set-Location "D:\all c\Desktop\brixtonpower\frontend"; npm run prepare:content
   ```
   Outcome: exit `0` — `Prepared 50 products (44 populated, 6 empty), 8 categories, 4 posts, 27 reviewed media files (3 hero, 24 product), 147 reconciliation rows, 0 unmatched blocks.` (`1.svg` and `2.svg` copied to `public/media/brand/`.)

2. **CDP acceptance verification against `http://localhost:3000`**
   ```powershell
   node "D:\all c\Desktop\brixtonpower\artifacts\phase-03\verify-phase03.mjs"
   ```
   Outcome: exit `0` — **9/9 checks passed** (initial runs against `http://127.0.0.1:3000` failed hydration because Next.js 16 blocks cross-origin dev HMR/assets from `127.0.0.1`; switching `BASE_URL` to `http://localhost:3000` resolved it):
   - `PASS`: Home minimal mode defaults (`hasVisibleHeader: false`, `hasFallbackNav: true`, `skipLinkHref: "#main-content"`)
   - `PASS`: Home full header toggle (`headerPresent=true`)
   - `PASS`: Desktop Products menu keyboard + `Escape` (`ArrowDown` opened `9` items, focused `"All Products"`, `Escape` closed and restored focus to trigger)
   - `PASS`: All internal links return HTTP `200` (`checked=13`, `broken=[]`)
   - `PASS`: Desktop `FloatingActions` no overlap (`topBottom: 820`, `waTop: 832`)
   - `PASS`: No horizontal overflow at `360`, `390`, `768`, `1024`, `1440`, `1920px` on `/` and `/products/` (`issues=[]`)
   - `PASS`: Mobile drawer `Escape` + scroll lock restoration + focus return (`bodyOverflow: "hidden"` open, `""` closed, dialog unmounted, focus returned to menu button)
   - `PASS`: Phone `FloatingActions` no overlap (`topBottom: 764`, `waTop: 776`)
   - `PASS`: Logo usage (`headerLogo: "/media/brand/1.svg"`, `footerLogo: "/media/brand/2.svg"`)

   Screenshots saved under `artifacts/phase-03/`:
   - `desktop-home-minimal.png` (`1440x900`)
   - `desktop-home-full-header.png` (`1440x900`)
   - `desktop-inner-header.png` (`1440x900`)
   - `desktop-product-menu-open.png` (`1440x900`)
   - `desktop-footer.png` (`1440x900`)
   - `phone-header-closed.png` (`390x844`)
   - `phone-drawer-open.png` (`390x844`)
   - `phone-footer.png` (`390x844`)

3. **Final frontend tests, lint, and production build**
   ```powershell
   Set-Location "D:\all c\Desktop\brixtonpower\frontend"; npm test; npm run lint; npm run build
   ```
   Outcome: exit `0` — `9/9` tests passed; ESLint `0` errors / `0` warnings (after capturing `triggerElement = triggerRef.current` in `MobileDrawer.js` effect cleanup); Next.js `16.5.3` Turbopack production build succeeded (non-blocking Turbopack warning noted for dynamic `fs.readFileSync(options.fixturePath)` in `fixture-adapter.js`).

4. **Regression checks (build kit + backend)**
   ```powershell
   node "D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\verify.mjs"; Set-Location "D:\all c\Desktop\brixtonpower\backend"; npm run lint; npm test
   ```
   Outcome: exit `0` — kit verified; backend lint passed; backend tests `4/4` passed.

### Flagged Unimplemented Destinations & Interim States

- **Route bodies (shell placeholders returning HTTP `200` with shared banner/breadcrumbs):**
  - `/` full homepage sections (target: Phase 04)
  - `/products/` catalogue grid and filters (target: Phase 05)
  - `/product-category/[slug]/` filtered category listing (target: Phase 05)
  - `/service/[slug]/` and `/products/[slug]/` product detail pages (target: Phase 06 — not yet routed)
  - `/aboutus/` company profile (target: Phase 07)
  - `/blogs/` and `/[articleSlug]/` article pages (target: Phase 08 — detail route not yet created)
  - `/contactus/` enquiry form and contact cards (target: Phase 09)
- **Social destinations (`Instagram`, `LinkedIn`, `YouTube`):** Verified URLs are not present in supplied fixtures; rendered as accessible non-navigating `<span role="img">` icons with `"link pending confirmation"` labels (no broken `#` links).
- **WhatsApp destination (`https://wa.me/919898967165`):** Derived from public phone `+91 98989 67165`; pending owner confirmation that this number supports WhatsApp business enquiries.
- **Footer category inclusion:** `Brass Auto Parts` is omitted in screenshots `11th.png`/`12th.png` but included in the footer alongside the other 7 categories so all 8 fixture categories are reachable pending business sign-off.
- **Missing background textures:** `page-banner-1.jpg` and `Map-1.png` were empty in `Images.csv`; neutral CSS gradient/grid (`InnerBanner`) and dot-pattern (`ContactStrip`) used instead of stock photos.
- **Minor dev/test notes:** Node `MODULE_TYPELESS_PACKAGE_JSON` warning persists on `prepare:content` and `npm test` (non-blocking). One temporary `.chrome-profile-9377` directory was cleaned up after Chrome exited. Next.js dev indicator badge (`N`) appears only in `next dev` screenshots.

### Outstanding Decisions (from `docs/Decisions.md`)

- Whether to keep the homepage header hidden (`minimal`, default matching screenshot 1) or display the inner-page header (`full`) on `/`.
- Font licensing permission for `Circular Std` (currently using `Plus Jakarta Sans` fallback).
- Verified social media profile URLs (Instagram, LinkedIn, YouTube) and WhatsApp business number confirmation.
- Signed-off product/category list including whether `Brass Auto Parts` belongs in the footer and resolves correctly.
- All earlier open decisions remain open (CMS vs developer-managed content, MongoDB vs MySQL, hosting/mailbox/DNS, original banner/map/product media, missing HTML for 6 grid records, marketing claims/legal copy, mobile design acceptance criteria).

### Next Step

- Phase 04 (`D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\prompts\04-hero.md`). Stop after Phase 03.

---

## Phase 04 | Homepage carousel

- **Status:** Completed
- **Date:** 2026-12-27

### Scope Completed

- Inspected reference screenshots `1st.png`, `2nd.png`, and `3rd.png` plus `fixtures/hero.json`.
- Built lightweight CSS-transition carousel (`frontend/src/components/home/HeroCarousel.js`, zero new dependencies, no changes to any approved Phase 03 header/shell files):
  - Renders the exact 3 slides in recorded order from `getPage("home").data.heroSlides` (`image-105_converted.webp`, `image-104_converted.webp`, `23656-1_converted.webp`).
  - Slide-specific image crops (`object-center`, `object-[55%_50%]`, `object-[65%_50%] md:object-center`), dark navy gradient overlay (`linear-gradient(90deg, rgba(33,30,59,0.90) 0%, rgba(33,30,59,0.72) 48%, rgba(22,20,42,0.45) 100%)`) + uniform scrim (`rgba(16,14,34,0.25)`), fixed height per breakpoint (`h-[540px] sm:h-[580px] lg:h-[620px]`) for zero layout jump.
  - Semantic heading hierarchy: Slide 0 renders `<h1>` (`max-w-[1160px] text-[30px] sm:text-4xl lg:text-[42px] xl:text-[46px]`), Slides 1–2 render `<h2>` with matching visual styles.
  - Primary red buttons (`OUR PRODUCTS` + icon) link to `/products/`; secondary buttons use corrected `hero.json` destinations (`CONTACT US` `/contactus/` without icon on Slide 1, `ABOUT US` `/aboutus/` with icon on Slide 2, `CONTACT US` `/contactus/` with icon on Slide 3). Inactive slides set `aria-hidden="true"`, `pointer-events-none`, and `tabIndex={-1}` on links.
  - Accessible controls: circular side prev/next arrows on `sm+` and compact bottom arrows on `< sm`, 3 ring/dot indicators (`aria-current="true"` on active), explicit Play/Pause toggle button (`aria-pressed`), keyboard `ArrowLeft`/`ArrowRight`, touch swipe (`>= 40px`), and autoplay (`5000ms`) pausing on user toggle, hover, focus, or `prefers-reduced-motion: reduce` (subscribed via `useSyncExternalStore`).
  - Responsive images via `next/image` with explicit `width={1650}`, `height={775}`, `sizes="100vw"`, Slide 0 `priority` + `fetchPriority="high"` + `loading="eager"`, Slides 1–2 `loading="lazy"`.
- Updated `frontend/src/app/(site)/page.js` to render `<HeroCarousel slides={homePage?.heroSlides || []} />` above the Phase 03 shell preview links (`/?header=minimal`, `/?header=full`, and inner preview routes).
- Fixed two visual issues spotted during screenshot inspection:
  - Added `absolute inset-0` on `<Image>` inside `HeroCarousel.js` so background photos no longer pushed text/CTAs below the `overflow-hidden` carousel frame.
  - Adjusted desktop heading width/size (`max-w-[1160px] lg:text-[42px] xl:text-[46px]`) so Slide 1 fits on a single line at `1440px` matching `1st.png`, and reduced phone CTA horizontal padding (`px-5 sm:px-7`) so Slide 3's two icon buttons sit side-by-side at `390px`.

### Files Created / Modified

- Created: `frontend/src/components/home/HeroCarousel.js`
- Modified: `frontend/src/app/(site)/page.js`
- Created: `artifacts/phase-04/verify-phase04.mjs` (private QA script)
- Created: `artifacts/phase-04/*.png` (6 screenshots; gitignored private QA evidence)

### Exact Windows PowerShell Commands & Verified Outcomes

1. **CDP acceptance verification against `http://localhost:3000`**
   ```powershell
   node "D:\all c\Desktop\brixtonpower\artifacts\phase-04\verify-phase04.mjs"
   ```
   Outcome: exit `0` — **8/8 checks passed** (note: initial runs failed only the `pausedWhenFocused` assertion because `el.click()` does not move DOM focus and `--headless=new` requires `Page.bringToFront` before programmatic `.focus()` fires `focusin`):
   - `PASS`: 3 slides in order + semantic `<h1>` + inactive links untabbable (`tabIndex="-1"`)
   - `PASS`: All 6 CTA destinations match `hero.json` and return HTTP `200` (`/products/`, `/contactus/`, `/products/`, `/aboutus/`, `/products/`, `/contactus/`)
   - `PASS`: Keyboard `ArrowRight`/`ArrowLeft` + pause toggle + focus/hover pause (`pauseState.pressed: "true"`, `pausedWhenFocused: "true"`, `afterArrowRight: "1"`, `afterArrowLeft: "0"`, `afterBlurUnpaused: "false"`, `pausedOnHover: "true"`)
   - `PASS`: No horizontal overflow at `360`, `390`, `768`, `1024`, `1440`, `1920px` (`issues=[]`)
   - `PASS`: Phone image avoids full `1650px` desktop asset (`widthAttr: "1650"`, `heightAttr: "775"`, `sizesAttr: "100vw"`, `naturalWidth: 390`, `requestedWidth: 640`, `/_next/image/?url=%2Fmedia%2Fhome%2Fimage-105_converted.webp&w=640&q=75`)
   - `PASS`: Touch swipe navigation on phone (`afterSwipeLeft: "1"`, `afterSecondSwipe: "2"`, `afterSwipeRight: "1"`)
   - `PASS`: Zero layout jump across all 3 slides (`desktopHeights: [620, 620, 620]`, `phoneHeights: [540, 540, 540]`)
   - `PASS`: Approved Phase 03 header toggle untouched (`homeMinimalHeader: false`, `homeFullHeader: true`)

   Screenshots saved and visually inspected under `artifacts/phase-04/`:
   - `desktop-slide-1.png` (`1440x900`)
   - `desktop-slide-2.png` (`1440x900`)
   - `desktop-slide-3.png` (`1440x900`)
   - `phone-slide-1.png` (`390x844`)
   - `phone-slide-2.png` (`390x844`)
   - `phone-slide-3.png` (`390x844`)

2. **Cleanup & final frontend test, lint, and production build**
   ```powershell
   Stop-Process -Id 19204 -Force; Set-Location "D:\all c\Desktop\brixtonpower\frontend"; npm test; npm run lint; npm run build
   ```
   Outcome: exit `0` — stopped lingering dev PID `19204`; `9/9` tests passed; ESLint `0` errors / `0` warnings; Next.js `16.5.3` Turbopack production build succeeded (same pre-existing non-blocking dynamic `fs.readFileSync(options.fixturePath)` warning in `fixture-adapter.js`).

3. **Regression checks (build kit + backend)**
   ```powershell
   node "D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\verify.mjs"; Set-Location "D:\all c\Desktop\brixtonpower\backend"; npm run lint; npm test
   ```
   Outcome: exit `0` — kit verified; backend lint passed; backend tests `4/4` passed.

### Notes & Unverified Items

- No real mobile screenshots were supplied in the kit; phone framing (`390x844`) was implemented with responsive typography, bottom prev/next controls, and slide-specific focal points pending owner sign-off.
- `prefers-reduced-motion: reduce` behavior is implemented via `useSyncExternalStore` + `motion-reduce:transition-none` (not emulated separately in CDP in this phase; scheduled for full QA in Phase 17).
- Homepage preview links below the hero reference the remaining homepage/inner phases (label updated to reflect prompt filenames `05–07`, `08`, `10`).

### Outstanding Decisions (from `docs/Decisions.md`)

- Confirm marketing claim `"60+ Years of Strength"` (combined family/director experience vs company incorporation date `14th August 2025`).
- Confirm homepage default header mode (`minimal` vs `full`).
- Confirm mobile responsive acceptance criteria across `360px` / `390px` viewports.
- All earlier open decisions from Phases 01–03 remain open (font licensing, social URLs, WhatsApp number, catalogue/category approvals, missing HTML/images, CMS/database/hosting/mailbox).

### Next Step

- Phase 05 (`D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\prompts\05-home-products.md`). Stop after Phase 04.

---

## Phase 05 | Five featured categories

- **Status:** Completed
- **Date:** 2026-12-27

### Visual Comparison & Asset Verification (`4th.png`)

- Exact order and mapping verified against `reference/To_Build/4th.png` and `reference/Recovered/`:
  1. `brass-electric-parts` — `Brass Electric Parts` -> `/product-category/brass-electric-parts/` — `32595-1_converted.webp` (`200x200`)
  2. `sanitary-parts` — `Brass Sanitary Parts` -> `/product-category/sanitary-parts/` — `132625-1_converted.webp` (`200x200`)
  3. `fasteners-nuts` — `Fasteners Nuts` (corrected from `Fastners Nuts` per `Audit.md`) -> `/product-category/fasteners-nuts/` — `2148816428-1_converted.webp` (`200x200`)
  4. `brass-hardware-parts` — `Brass Hardware Parts` -> `/product-category/brass-hardware-parts/` — `image-106_converted.webp` (`200x200`)
  5. `gas-parts` — `Gas Parts` -> `/product-category/gas-parts/` — `image-107_converted.webp` (`200x200`)
- Row width, gutter, heading wrap, and spacing at `1440px`: `#FBF1EF` section background (`py-16 lg:py-24`), centered `#D35046` pill `"SHAPING METAL, DRIVING PROGRESS."`, 2-line centered `<h2>` (`max-w-[740px]`: `"Trusted Brass Manufacturing & Export"` / `"Services"`), `1200px` container, 5 equal tiles (`211px` wide × `328px` tall, `tops: [305, 305, 305, 305, 305]`, uniform `20px` gutter), red uppercase `"LEARN MORE"` actions with arrow icon.

### Scope Completed

- Extended `frontend/scripts/prepare-catalogue.mjs` to copy the 5 featured-category WebP files into `frontend/public/media/home/` with exact case-sensitive and `Images.csv` dimension checks, add `featuredCategories` to `pages.home` in `catalogue-fixture.json`, and record `featuredCategoryAssets` (5 entries) separately in `media-manifest.json` without changing Phase 02's `totalAssets: 27`.
- Updated `frontend/tests/content-adapter.test.js` to verify `manifest.featuredCategoryAssets.length === 5`, the exact 5 ordered slugs, corrected `"Fasteners Nuts"` spelling, valid `/product-category/.../` hrefs, and `34` total files in `public/media/`.
- Created server component `frontend/src/components/home/FeaturedCategoriesSection.js` with 5-column desktop grid (`lg:grid-cols-5`), clean tablet (`md:grid-cols-3`, `sm:grid-cols-2`) and phone (`grid-cols-1`) wrapping, full-card clickable stretched `<Link>`, zero theme-demo links, and zero duplicated hidden template content.
- Updated `frontend/src/app/(site)/page.js` to mount `<FeaturedCategoriesSection>` directly below `<HeroCarousel>`, keeping a compact header-mode preview strip (`/?header=minimal`, `/?header=full`) below for the first design review.

### Files Created / Modified

- Modified: `frontend/scripts/prepare-catalogue.mjs`
- Modified: `frontend/src/lib/content/generated/catalogue-fixture.json` (regenerated)
- Modified: `frontend/src/lib/content/generated/media-manifest.json` (regenerated)
- Created: `frontend/public/media/home/32595-1_converted.webp`
- Created: `frontend/public/media/home/132625-1_converted.webp`
- Created: `frontend/public/media/home/2148816428-1_converted.webp`
- Created: `frontend/public/media/home/image-106_converted.webp`
- Created: `frontend/public/media/home/image-107_converted.webp`
- Modified: `frontend/tests/content-adapter.test.js`
- Created: `frontend/src/components/home/FeaturedCategoriesSection.js`
- Modified: `frontend/src/app/(site)/page.js`
- Created: `artifacts/phase-05/verify-phase05.mjs` (private QA script)
- Created: `artifacts/phase-05/*.png` (4 screenshots for first design review; gitignored private QA evidence)

### Exact Windows PowerShell Commands & Verified Outcomes

1. **Regenerate catalogue & copy 5 featured category WebP assets**
   ```powershell
   Set-Location "D:\all c\Desktop\brixtonpower\frontend"; npm run prepare:content
   ```
   Outcome: exit `0` — `Prepared 50 products (44 populated, 6 empty), 8 categories, 4 posts, 27 reviewed media files (3 hero, 24 product), 147 reconciliation rows, 0 unmatched blocks.` (Plus 2 brand SVGs and 5 featured category WebPs = `34` files in `public/media/`.)

2. **Frontend tests, ESLint, and production build**
   ```powershell
   Set-Location "D:\all c\Desktop\brixtonpower\frontend"; npm test; npm run lint; npm run build
   ```
   Outcome: exit `0` — `9/9` tests passed; ESLint `0` errors / `0` warnings; Next.js `16.5.3` Turbopack build succeeded (same pre-existing dynamic `fs.readFileSync(options.fixturePath)` warning in `fixture-adapter.js`).

3. **CDP acceptance verification against fresh `http://localhost:3000`**
   ```powershell
   node "D:\all c\Desktop\brixtonpower\artifacts\phase-05\verify-phase05.mjs"
   ```
   Outcome: exit `0` — **7/7 checks passed** (note: first run hit stale PID `23232` caching the old `catalogue-fixture.json` in memory; stopping PID `23232` and starting a fresh `next dev` resolved it):
   - `PASS`: Exact 5 tiles in order with no duplicates (`brass-electric-parts`, `sanitary-parts`, `fasteners-nuts`, `brass-hardware-parts`, `gas-parts`)
   - `PASS`: All 5 links valid internal `/product-category/.../` routes returning HTTP `200` (no theme-demo links)
   - `PASS`: All 5 category WebP images loaded matching expected filenames (`complete: true`, `naturalWidth: 162`)
   - `PASS`: Desktop `1440px` single row (`containerWidth: 1200`, `tops: [305,305,305,305,305]`, `widths: [211,211,211,211,211]`, `heights: [328,328,328,328,328]`, `gutters: [20,20,20,20]`)
   - `PASS`: Keyboard focus state active on category tile (`isFocused: true`, `focusWithinMatches: true`)
   - `PASS`: Long label resilience preserves equal row height and zero overflow (`heights: [401,401,401,401,401]`, `equalHeights: true`, `overflow: false`)
   - `PASS`: No horizontal overflow at `360`, `390`, `768`, `1024`, `1440`, `1920px` (`issues=[]`)

   First design review screenshots saved and visually inspected under `artifacts/phase-05/`:
   - `desktop-featured-categories.png` (`1440x900`)
   - `desktop-featured-focus.png` (`1440x900`)
   - `tablet-featured-categories.png` (`768x1024`)
   - `phone-featured-categories.png` (`390x844`)

4. **Regression checks (build kit + backend)**
   ```powershell
   node "D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\verify.mjs"; Set-Location "D:\all c\Desktop\brixtonpower\backend"; npm run lint; npm test
   ```
   Outcome: exit `0` — kit verified; backend lint passed; backend tests `4/4` passed.

### Flagged Media & Visual Review Items

- **Subject mismatches carried from original site (`4th.png`):**
  - `32595-1_converted.webp` (used for **Brass Electric Parts**) depicts brass wood screws.
  - `2148816428-1_converted.webp` (used for **Fasteners Nuts**) depicts a hand probing a circuit board.
- **Watermark detected:** `image-106_converted.webp` (used for **Brass Hardware Parts**) carries faint `"RMS"` watermark text.
- **Low source resolution:** All 5 recovered category WebPs are `200x200`; on `390px` phone they upscale inside the square card container. Request full-resolution, watermark-free, subject-matched photos from the owner before launch.
- **Minor focus styling note:** Because `globals.css` defines an unlayered `:focus-visible` outline and each card uses `focus-within:ring-2`, focusing a tile link renders both an outer card ring and an inner `"LEARN MORE"` outline (clearly visible and high-contrast, optionally consolidate in Phase 17 polish).

### Outstanding Decisions (from `docs/Decisions.md`)

- Owner replacement/approval of the 5 featured category images (subject mismatches, RMS watermark, and `200x200` source size).
- First design review sign-off on inner/homepage header (`minimal` vs `full`), hero carousel (Phase 04), and five featured category tiles (Phase 05).
- Confirm corrected spelling `"Fasteners Nuts"` (replacing legacy `"Fastners Nuts"`).
- All earlier open decisions from Phases 01–04 remain open (font licensing, social URLs, WhatsApp number, `"60+"` claim, catalogue/category approvals, missing HTML/images, CMS/database/hosting/mailbox, mobile acceptance criteria).

### Next Step

- Phase 06 (`D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\prompts\06-home-company.md`). Stop after Phase 05.

---

## Phase 06 | Company collage, video and counters

- **Status:** Completed
- **Date:** 2026-12-27

### Scope Completed

- Inspected screenshots `5th.png` and `6th.png`, `fixtures/pages.json`, and recovered collage WebPs (`abI1.webp` `370x451`, `abI2.webp` `250x258`, `abI3.webp` `245x240`).
- Extended `frontend/scripts/prepare-catalogue.mjs` to copy `abI1.webp`, `abI2.webp`, and `abI3.webp` into `frontend/public/media/home/` (exact case-sensitive and `Images.csv` dimension checks), add `companyOverview` to `pages.home` (eyebrow, heading, plain `body`, structured `bodySegments` for safe bold accents without executable HTML, `ctaHref: "/aboutus/"`, YouTube video `vVoMe8oYPsw`, 3 data-driven counters, `images`, `status: "draft"`), and record `companyCollageAssets` (`3` entries) separately in `media-manifest.json` while keeping Phase 02's `totalAssets: 27`.
- Updated `frontend/tests/content-adapter.test.js` to verify `companyCollageAssets.length === 3`, `video.videoId === "vVoMe8oYPsw"`, `counters.length === 3`, `ctaHref === "/aboutus/"`, and `37` total files under `public/media/`.
- Created client components under `frontend/src/components/home/`:
  - `CompanyCounters.js`: initializes state directly to final targets (`60`, `1000`, `20`) so SSR HTML and JS-disabled browsers display `60+`, `1,000+`, `20+`; animates once via `IntersectionObserver` + `requestAnimationFrame` (`~900ms`) only when `prefers-reduced-motion` is not enabled (subscribed via `useSyncExternalStore`). Label sizing set to `text-sm` so all 3 labels fit on one line on desktop matching `5th.png`.
  - `CompanyVideoModal.js`: renders nothing until user action (zero `<iframe>` before Play); mounts `https://www.youtube-nocookie.com/embed/vVoMe8oYPsw?autoplay=1&rel=0` inside a labeled `role="dialog"` (`aria-modal="true"`) with `44x44` Close button, `Watch on YouTube` fallback link, scroll lock + restoration, `Tab`/`Shift+Tab` focus trap, `Escape` / backdrop close, focus restoration to Play trigger (`triggerElement` captured in effect), and complete unmount on close so playback stops cleanly.
  - `CompanyOverviewSection.js`: recreates the overlapping 3-image collage (`abI3.webp` top-right, `abI1.webp` center with sparks, `abI2.webp` bottom-left, red CSS dot-grid top-left, red Play trigger overlapping bottom-right of `abI1.webp`) paired with right-column pill, heading, unapproved preview copy preserving supplied wording, `<CompanyCounters />`, and `"KNOW US MORE"` CTA linking to `/aboutus/`.
- Mounted `<CompanyOverviewSection />` in `frontend/src/app/(site)/page.js` directly below `<FeaturedCategoriesSection />`.

### Files Created / Modified

- Modified: `frontend/scripts/prepare-catalogue.mjs`
- Modified: `frontend/src/lib/content/generated/catalogue-fixture.json` (regenerated)
- Modified: `frontend/src/lib/content/generated/media-manifest.json` (regenerated)
- Created: `frontend/public/media/home/abI1.webp`
- Created: `frontend/public/media/home/abI2.webp`
- Created: `frontend/public/media/home/abI3.webp`
- Modified: `frontend/tests/content-adapter.test.js`
- Created: `frontend/src/components/home/CompanyCounters.js`
- Created: `frontend/src/components/home/CompanyVideoModal.js`
- Created: `frontend/src/components/home/CompanyOverviewSection.js`
- Modified: `frontend/src/app/(site)/page.js`
- Created: `artifacts/phase-06/verify-phase06.mjs` (private QA script)
- Created: `artifacts/phase-06/*.png` (4 screenshots; gitignored private QA evidence)

### Exact Windows PowerShell Commands & Verified Outcomes

1. **Regenerate catalogue & copy collage WebPs**
   ```powershell
   Set-Location "D:\all c\Desktop\brixtonpower\frontend"; npm run prepare:content
   ```
   Outcome: exit `0` — `37` total files under `public/media/`.

2. **CDP + SSR acceptance verification against fresh `http://localhost:3000`**
   ```powershell
   node "D:\all c\Desktop\brixtonpower\artifacts\phase-06\verify-phase06.mjs"
   ```
   Outcome: exit `0` — **5/5 checks passed** (stale PID `18160` on port 3000 was stopped first; initial run's SSR check rejected the RSC `<script>` payload string for `video.embedUrl`, fixed to assert `!/<iframe\b/i.test(ssr.body)`):
   - `PASS`: SSR HTML (no JS) renders final counters (`60+`, `1,000+`, `20+`) and zero `<iframe>` elements (`status: 200`, `ssrHasCounters: true`, `ssrHasNoIframe: true`)
   - `PASS`: Zero `<iframe>` before user clicks Play (`iframeCount=0`)
   - `PASS`: Final counter values (`["60+", "1,000+", "20+"]`), all 3 collage images loaded & bounded (`abI3.webp`, `abI1.webp`, `abI2.webp`), and `/aboutus/` returns HTTP `200`
   - `PASS`: Modal open/close **twice** (Close #1 via `Escape`, Close #2 via Close button click), focus trap (`trapFocusStillInside: true`), scroll lock (`"hidden"` open, `""` closed), `iframe` mounted (`vVoMe8oYPsw`) only while open and completely unmounted on close (`iframeCount: 0`), focus restored to trigger on both closes
   - `PASS`: No horizontal overflow at `360`, `390`, `768`, `1024`, `1440`, `1920px` (`issues=[]`)

   Screenshots saved and visually inspected under `artifacts/phase-06/`:
   - `desktop-company.png` (`1440x900`)
   - `desktop-video-modal.png` (`1440x900`)
   - `tablet-company.png` (`768x1024`)
   - `phone-company.png` (`390x844`)

3. **Final frontend tests, lint, and production build**
   ```powershell
   Set-Location "D:\all c\Desktop\brixtonpower\frontend"; npm test; npm run lint; npm run build
   ```
   Outcome: exit `0` — `9/9` tests passed; ESLint `0` errors / `0` warnings; Next.js `16.5.3` Turbopack build succeeded (same pre-existing dynamic `fs.readFileSync(options.fixturePath)` warning in `fixture-adapter.js`).

4. **Regression checks (build kit + backend)**
   ```powershell
   node "D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\verify.mjs"; Set-Location "D:\all c\Desktop\brixtonpower\backend"; npm run lint; npm test
   ```
   Outcome: exit `0` — kit verified; backend lint passed; backend tests `4/4` passed.

### External Playback Limitations & Notes

- **YouTube embed playback (`vVoMe8oYPsw`):** In `desktop-video-modal.png` under headless Chromium, the `youtube-nocookie.com` iframe mounts with the expected URL and aspect ratio but renders a black video frame without streaming playback due to external network/autoplay/third-party embed behavior in headless verification. Real audio/video playback, region/embed permissions, and YouTube's autoplay policy must be verified in a normal desktop/mobile browser before launch; a `"Watch on YouTube"` fallback link is included inside the dialog.
- **Note on `abI2.webp` reuse:** `abI2.webp` (`250x258`, brass screws) matches the same photo as featured category `32595-1_converted.webp` (`200x200`); confirm whether a distinct image is desired.
- **Counter animation & reduced motion:** `prefers-reduced-motion` is handled via `useSyncExternalStore` (skipping animation when reduced motion is active); full reduced-motion CDP emulation is slated for Phase 17 QA.

### Outstanding Decisions (from `docs/Decisions.md`)

- Owner approval of supplied company overview wording and marketing claims (`"60+ years of combined industrial expertise"` vs incorporation date `14th August 2025`, `"1000+ precision-engineered brass and metal components"`, `"20+ countries"`, `"100% quality"`).
- Confirmation that YouTube video `vVoMe8oYPsw` permits external embedding and should remain the official manufacturing video (plus privacy/consent preference for `youtube-nocookie.com`).
- All earlier open decisions from Phases 01–05 remain open (featured category image mismatches/RMS watermark/`200x200` size, font licensing, social URLs, WhatsApp number, homepage header default, catalogue/category approvals, missing HTML/images, CMS/database/hosting/mailbox, mobile acceptance criteria).

### Next Step

- Phase 07 (`D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\prompts\07-home-finish.md`). Stop after Phase 06.

---

## Phase 07 | Benefits, industries, blog previews and CTA

- **Status:** Completed
- **Date:** 2026-12-27

### Scope Completed

- Inspected reference screenshots `7th.png`, `8th.png`, `9th.png`, and `10th.png` (plus `11th.png`/`12th.png` from Phase 03) and verified recovered WebPs (`YBPL.webp`, 5 industry WebPs, 4 blog cover WebPs).
- Extended `frontend/scripts/prepare-catalogue.mjs` to:
  - Clean and populate `frontend/public/media/industries/` (`Custom-Manufacturing.webp`, `Sanitary-Plumbing.webp`, `Automotive.webp`, `Industrial-Fasteners.webp`, `Electrical-Electronics.webp`) and `frontend/public/media/blog/` (`blog1-1024x481.webp`, `blog2-1024x481.webp`, `blog3-1024x481.webp`, `blog4-768x361.webp`), plus copy `YBPL.webp` into `frontend/public/media/home/` (all verified case-sensitive + positive `Images.csv` dimensions).
  - Attach verified `cover` images to all 4 posts in `catalogue-fixture.json` while keeping `publishedAt: null`.
  - Add `benefits` (4 items + `YBPL.webp` + `/aboutus/`), `industries` (5 ordered items matching `9th.png`), and `blogPreview` (3 observed home slugs matching `10th.png`) to `pages.home`.
  - Record `homeFinishAssets` (`10` entries) separately in `media-manifest.json` while preserving Phase 02's `totalAssets: 27`.
- Updated `frontend/tests/content-adapter.test.js` to assert `homeFinishAssets.length === 10`, `4` benefits, `5` industries, `3` home blog slugs, all 4 posts having non-null `cover` and `publishedAt === null`, and `47` total files under `public/media/`.
- Created homepage sections under `frontend/src/components/home/`:
  - `BenefitsSection.js` (`#FBF1EF` band, centered pill + 2-line heading, 4 icon-and-text rows with crisp custom red outline SVGs, right `YBPL.webp` photo + red `"LEARN MORE"` link to `/aboutus/`).
  - `IndustriesStrip.js` (white band with subtle CSS dot texture, 3-up desktop / 2-up tablet / 1-up phone accessible strip over all 5 industries with prev/next buttons, `ArrowLeft`/`ArrowRight` keyboard controls, and `aria-live="polite"`).
  - `BlogPreviewSection.js` (`#FBF1EF` band, 3-column grid using verified slugs/covers, **full untruncated accessible titles**, unverified dates/comment counts hidden because `publishedAt` is `null`, stretched `"READ MORE"` links).
- Created `frontend/src/app/(site)/[articleSlug]/page.js` (preview article route rendering `<InnerBanner>`, cover image, and structured `bodyBlocks`, returning `notFound()` for unknown slugs) so all 3 home article links return HTTP `200`.
- Updated `frontend/src/app/(site)/page.js` to compose the full reference homepage order (omitting any team block and removing the temporary Phase 05–06 design review strip; reusing shared `<ContactStrip />` and `<Footer />` once via `SiteShell.js`).

### Files Created / Modified

- Modified: `frontend/scripts/prepare-catalogue.mjs`
- Modified: `frontend/src/lib/content/generated/catalogue-fixture.json` (regenerated)
- Modified: `frontend/src/lib/content/generated/media-manifest.json` (regenerated)
- Created: `frontend/public/media/home/YBPL.webp`
- Created: `frontend/public/media/industries/` (5 `.webp` files)
- Created: `frontend/public/media/blog/` (4 `.webp` files)
- Modified: `frontend/tests/content-adapter.test.js`
- Created: `frontend/src/components/home/BenefitsSection.js`
- Created: `frontend/src/components/home/IndustriesStrip.js`
- Created: `frontend/src/components/home/BlogPreviewSection.js`
- Created: `frontend/src/app/(site)/[articleSlug]/page.js`
- Modified: `frontend/src/app/(site)/page.js`
- Created: `artifacts/phase-07/verify-phase07.mjs` (private QA script)
- Created: `artifacts/phase-07/*.png` (5 screenshots; gitignored private QA evidence)

### Exact Windows PowerShell Commands & Verified Outcomes

1. **Regenerate catalogue & copy Phase 07 media**
   ```powershell
   Set-Location "D:\all c\Desktop\brixtonpower\frontend"; npm run prepare:content
   ```
   Outcome: exit `0` — `47` total files under `public/media/`.

2. **Frontend tests, ESLint, and production build**
   ```powershell
   Set-Location "D:\all c\Desktop\brixtonpower\frontend"; npm test; npm run lint; npm run build
   ```
   Outcome: exit `0` — `9/9` tests passed; ESLint `0` errors / `0` warnings; Next.js `16.5.3` Turbopack build succeeded (new route `ƒ /[articleSlug]`; same pre-existing dynamic `fs.readFileSync(options.fixturePath)` warning in `fixture-adapter.js`).

3. **CDP acceptance verification against fresh `http://localhost:3000`**
   ```powershell
   node "D:\all c\Desktop\brixtonpower\artifacts\phase-07\verify-phase07.mjs"
   ```
   Outcome: exit `0` — **7/7 checks passed**:
   - `PASS`: Exact section order (`carousel`, `featured-categories`, `company-overview`, `why-brixton-power`, `industries-we-serve`, `home-blogs`), alternating `#FBF1EF`/`#FFFFFF` backgrounds, single `ContactStrip` (`1`), single `Footer` (`1`), zero team block on Home
   - `PASS`: Benefits: `4` items, `YBPL.webp` loaded, `/aboutus/` CTA HTTP `200`
   - `PASS`: Industries: `5` WebPs loaded, prev/next transitions `["0", "1", "2", "1"]`
   - `PASS`: Blogs: `3` cards with full untruncated titles, zero `"September 24"` / `"0 Comment"` unverified metadata, all 3 article links return HTTP `200`
   - `PASS`: Shared `ContactStrip` CTA links to `/contactus/` HTTP `200`
   - `PASS`: No horizontal overflow at `360`, `390`, `768`, `1024`, `1440`, `1920px` (`issues=[]`)
   - `PASS`: Reduced motion (`prefers-reduced-motion: reduce`) pauses `HeroCarousel` (`heroPaused: "true"`) and sets `scrollBehavior: "auto"`

   Screenshots saved and visually inspected under `artifacts/phase-07/`:
   - `desktop-home-full.png` (`1440px` full-page)
   - `desktop-benefits.png` (`1440x900`)
   - `desktop-industries.png` (`1440x900`)
   - `desktop-blogs.png` (`1440x900`)
   - `phone-home-360.png` (`360x800`)

4. **Regression checks (build kit + backend)**
   ```powershell
   node "D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\verify.mjs"; Set-Location "D:\all c\Desktop\brixtonpower\backend"; npm run lint; npm test
   ```
   Outcome: exit `0` — kit verified; backend lint passed; backend tests `4/4` passed.

### Flagged Content & Asset Items

- **Source copy grammar:** `"Get Every Single Updates"` preserved verbatim from `10th.png` / `fixtures/pages.json`; confirm whether to correct to `"Get Every Single Update"` or `"Latest Updates"`.
- **Blog cover `blog4-768x361.webp` (4th post, not shown in home top-3):** Contains baked-in banner text (`"BRASS COMPONENTS: THE BACKBONE OF INDUSTRIAL INNOVATION"`) and uses `768x361` size variant (larger sizes empty in `Images.csv`). Flagged for replacement before launch.
- **Unverified blog metadata hidden:** Reference `10th.png` displays `"September 24, 2025"` and `"0 Comment"`; hidden in implementation pending verified publication dates (no comment system is in scope).
- **Missing world-map background texture:** `Map-1.png` is empty in `Images.csv`, so `IndustriesStrip` uses a subtle CSS dot pattern consistent with `ContactStrip`.

### Outstanding Decisions (from `docs/Decisions.md`)

- Confirm final copy for `"Get Every Single Updates"` and marketing claims in Benefits (`"60+ years"`, `"20+ countries"`).
- Confirm verified publication dates and approved cover images for all 4 blog articles (especially replacing `blog4-768x361.webp`).
- All earlier open decisions from Phases 01–06 remain open (featured category image mismatches/RMS watermark/`200x200` size, YouTube embed confirmation, font licensing, social URLs, WhatsApp number, homepage header mode, catalogue/category approvals, missing HTML/images, CMS/database/hosting/mailbox, mobile acceptance criteria).

### Next Step

- Phase 08 (`D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\prompts\08-catalogue.md`). Stop after Phase 07.

---

## Phase 08 | Product listing and category archives

- **Status:** Completed
- **Date:** 2026-12-27

### Scope Completed

- Inspected catalogue screenshots (`15th.png`, `22nd.png`, `25th.png`, `30th.png`) and `reference/Grid.csv`.
- Built reusable catalogue components under `frontend/src/components/catalogue/`:
  - `display-name.js`: maps visible `"Brass Terminsal"` -> `"Brass Terminals"` while keeping the legacy `/service/brass-terminsal/` route intact.
  - `ProductCard.js`: matching `aspect-[300/141]` media container, permanent visible product name bar + red arrow stretched `<Link>` to exact `legacyPath` (`/service/.../` or `/products/.../`), and deliberate named fallback (`"Image pending"` badge + product name on warm `#FBF1EF` dashed surface) for all `26` missing assets (`null`).
  - `ProductGrid.js`: responsive `3` desktop (`lg:grid-cols-3`), `2` tablet (`sm:grid-cols-2`), `1` phone (`grid-cols-1`) grid preserving original `Grid.csv` order.
  - `CategoryFilterBar.js`: real `<Link>` tabs for `All` + all `8` categories (`aria-current="page"` on active tab), supporting both query filtering (`/products/?category=...`) and category archive routing (`/product-category/[slug]/`).
  - `ArchivePagination.js`: accessible pagination `<nav>` linking page 1 to `/product-category/[slug]/` and pages `2..N` to `/product-category/[slug]/page/[number]/`.
  - `CategoryArchiveView.js`: shared server view for category archive pages using the same `getCategories` / `getProducts` adapter.
- Implemented routes:
  - `frontend/src/app/(site)/products/page.js`: URL-driven `?category=` filter (`All=50`, restores on refresh and Browser Back), graceful unknown-category notice (`data-testid="unknown-category-notice"`).
  - `frontend/src/app/(site)/product-category/[slug]/page.js`: validated category archive (`notFound()` for unknown slugs), page size `12`.
  - `frontend/src/app/(site)/product-category/[slug]/page/[number]/page.js`: strict `/^[1-9]\d*$/` validation (`notFound()` for invalid/out-of-range, `redirect` for page `1` -> base category URL).
  - `frontend/src/app/(site)/service/[slug]/page.js` and `frontend/src/app/(site)/products/[slug]/page.js`: minimal preview detail routes backed by `getProductByPath("service" | "products", slug)` so every product card link returns HTTP `200` and Browser Back works cleanly ahead of Phase 09.
- Kept all `97` alternate archive-only routes outside active listings in `artifacts/phase-02/reconciliation.csv` (`unapproved-not-added`).

### Files Created / Modified

- Created: `frontend/src/components/catalogue/display-name.js`
- Created: `frontend/src/components/catalogue/ProductCard.js`
- Created: `frontend/src/components/catalogue/ProductGrid.js`
- Created: `frontend/src/components/catalogue/CategoryFilterBar.js`
- Created: `frontend/src/components/catalogue/ArchivePagination.js`
- Created: `frontend/src/components/catalogue/CategoryArchiveView.js`
- Modified: `frontend/src/app/(site)/products/page.js`
- Modified: `frontend/src/app/(site)/product-category/[slug]/page.js`
- Created: `frontend/src/app/(site)/product-category/[slug]/page/[number]/page.js`
- Created: `frontend/src/app/(site)/service/[slug]/page.js`
- Created: `frontend/src/app/(site)/products/[slug]/page.js`
- Created: `artifacts/phase-08/verify-phase08.mjs` (private QA script)
- Created: `artifacts/phase-08/*.png` (5 screenshots; gitignored private QA evidence)

### Exact Windows PowerShell Commands & Verified Outcomes

1. **Frontend tests, ESLint, and production build**
   ```powershell
   Set-Location "D:\all c\Desktop\brixtonpower\frontend"; npm test; npm run lint; npm run build
   ```
   Outcome: exit `0` — `9/9` tests passed; ESLint `0` errors / `0` warnings; Next.js `16.5.3` Turbopack build succeeded (routes `ƒ /products`, `ƒ /product-category/[slug]`, `ƒ /product-category/[slug]/page/[number]`, `ƒ /products/[slug]`, `ƒ /service/[slug]`; same pre-existing dynamic `fs.readFileSync(options.fixturePath)` warning in `fixture-adapter.js`).

2. **CDP acceptance verification against fresh `http://localhost:3000`**
   ```powershell
   node "D:\all c\Desktop\brixtonpower\artifacts\phase-08\verify-phase08.mjs"
   ```
   Outcome: exit `0` — **8/8 checks passed**:
   - `PASS`: All 9 filter counts match `Grid.csv` fixture set (`all: 50`, `brass-hardware-parts: 14`, `fasteners-nuts: 12`, `bolts: 10`, `gas-parts: 8`, `agro-parts: 3`, `brass-auto-parts: 1`, `brass-electric-parts: 1`, `sanitary-parts: 1`)
   - `PASS`: Category archive pagination, redirect, and `404` bounds (`hwP1: "200 (12)"`, `hwP2: "200 (2)"`, `hwP1Redirect: "307 -> /product-category/brass-hardware-parts/"`, `hwP3: 404`, `hwP0: 404`, `hwPAbc: 404`, `boltsP2: 404`, `unknownArchive: 404`)
   - `PASS`: Both `/service/square-nuts/` and `/products/brass-reducers/` detail links return HTTP `200`, and `/service/brass-terminsal/` renders corrected `"Brass Terminals"` heading
   - `PASS`: Unknown `/products/?category=unknown` shows graceful notice (`noticePresent=true`)
   - `PASS`: Missing assets render named fallbacks (`Square Nuts`, `Slotted Nuts`, `totalFallbackCount: 26`), and `grid-050` displays `"Brass Terminals"` linking to `/service/brass-terminsal/`
   - `PASS`: Keyboard focus, refresh URL state, and Browser Back from `/service/square-nuts/` restore `/products/?category=fasteners-nuts` (`cards: 12`, `activeTab: "Fasteners Nuts"`)
   - `PASS`: Responsive grid columns (`desktopCols: 3`, `tabletCols: 2`, `phoneCols: 1`)
   - `PASS`: No horizontal overflow at `360`, `390`, `768`, `1024`, `1440`, `1920px` (`issues=[]`)

   Screenshots saved and visually inspected under `artifacts/phase-08/`:
   - `desktop-products-all.png` (`1440x900`)
   - `desktop-products-filtered.png` (`1440x900`)
   - `desktop-category-archive-p1.png` (`1440x900`)
   - `tablet-products.png` (`768x1024`)
   - `phone-products.png` (`390x844`)

3. **Regression checks (build kit + backend)**
   ```powershell
   node "D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\verify.mjs"; Set-Location "D:\all c\Desktop\brixtonpower\backend"; npm run lint; npm test
   ```
   Outcome: exit `0` — kit verified; backend lint passed; backend tests `4/4` passed.

### Notes & Unverified Items

- **Category archive HTML inspection:** Raw WordPress category archive HTML (`Website.zip`) is not unpacked inside `Brixton-Build-Kit/BrixtonPower/reference/`, so archive sidebar/form markup could not be inspected directly here. Category archive pages share the clean grid layout and filter navigation without introducing speculative forms/sidebars; full detail sidebar and enquiry form arrive in Phase 09.
- **Unapproved archive-only items:** `97` non-grid legacy routes remain unapproved in `artifacts/phase-02/reconciliation.csv` (not auto-added to active listings).
- **Display spelling vs URL slug:** `"Brass Terminsal"` is corrected to `"Brass Terminals"` in visible headings/cards/alt text while preserving `/service/brass-terminsal/` pending redirect sign-off.
- **Missing & thumbnail-only media:** `26` of `50` grid items lack matched image files (`Image pending` fallback shown); `19` use `300x141` thumbnails and `5` use `1600px` larger matches.

### Outstanding Decisions (from `docs/Decisions.md`)

- Signed-off product list, category assignments (`Brass Auto Parts` returning `Electric Terminals`), extra archive-only records (`97` routes in `reconciliation.csv`), and whether `/service/brass-terminsal/` should redirect to a corrected slug.
- Original full-size images for the `26` missing and `19` thumbnail-only grid products.
- All earlier open decisions from Phases 01–07 remain open (homepage header mode, font licensing, social URLs, WhatsApp number, featured category images, `blog4-768x361.webp`, `"Get Every Single Updates"`, YouTube embed, marketing claims, CMS/database/hosting/mailbox, mobile acceptance criteria).

### Next Step

- Phase 09 (`D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\prompts\09-product-detail.md`). Stop after Phase 08.

---

## Phase 09 | Reusable details, accordions and short enquiry

- **Status:** Completed
- **Date:** 2026-12-27

### Scope Completed

- Inspected screenshots `36th.png`, `37th.png`, `38th.png`, `39th.png`, `41st.png`, `42nd.png`, `43rd.png`, and `52th.png` (Square Nuts, Agricultural Pump Parts, Sprinkler Parts).
- Built shared product detail components under `frontend/src/components/catalogue/`:
  - `CategoryProductAccordion.js`: `"CATEGORY & ITS PRODUCTS"` sidebar accordion grouping all `50` draft products across the `8` ordered categories; expands the active product's category by default; full keyboard support (`ArrowDown`/`ArrowUp`/`Home`/`End` across triggers, `Enter`/`Space` toggle); `aria-expanded`, `aria-controls`, `role="region"`, and `aria-current="page"` on the active product.
  - `ProductEnquiryForm.js`: short email + message enquiry form carrying hidden `productId`, visible product name/ID context, client validation (`role="alert"`), explicit preview-mode banner, and on valid submit renders `"Preview only — not sent"` (`role="status"`) explicitly stating nothing was transmitted or stored (with direct email/phone fallback). Zero fabricated success messages.
  - `ProductDetailView.js`: single shared renderer used by both `/service/[slug]/` and `/products/[slug]/`, featuring `<InnerBanner>` + breadcrumbs, optional primary image (omitted completely when `null`, full-width when `width >= 800`, centered unstretched card frame for `300x141` thumbnails), named enquiry-only fallback (`data-testid="product-detail-empty-fallback"`) for missing detail records without inventing specs, `Overview`, 2-column type cards (omitting image slot cleanly for text-only types), ordered sections (`Applications`, `Installation Tips`, `Maintenance`, `Advantages / Comparison With ...`) with red circular arrow bullets, and narrower right sidebar (`lg:col-span-4`) stacking cleanly below main content on mobile.
- Wired both `frontend/src/app/(site)/service/[slug]/page.js` and `frontend/src/app/(site)/products/[slug]/page.js` to `<ProductDetailView>` via `getProductByPath("service" | "products", slug)` (`notFound()` for unknown slugs or mismatched prefixes).

### Files Created / Modified

- Created: `frontend/src/components/catalogue/CategoryProductAccordion.js`
- Created: `frontend/src/components/catalogue/ProductEnquiryForm.js`
- Created: `frontend/src/components/catalogue/ProductDetailView.js`
- Modified: `frontend/src/app/(site)/service/[slug]/page.js`
- Modified: `frontend/src/app/(site)/products/[slug]/page.js`
- Created: `artifacts/phase-09/verify-phase09.mjs` (private QA script)
- Created: `artifacts/phase-09/*.png` (5 screenshots; gitignored private QA evidence)

### Exact Windows PowerShell Commands & Verified Outcomes

1. **Frontend tests, ESLint, and production build**
   ```powershell
   Set-Location "D:\all c\Desktop\brixtonpower\frontend"; npm test; npm run lint; npm run build
   ```
   Outcome: exit `0` — `9/9` tests passed; ESLint `0` errors / `0` warnings; Next.js `16.5.3` Turbopack build succeeded (same pre-existing dynamic `fs.readFileSync(options.fixturePath)` warning in `fixture-adapter.js`).

2. **CDP acceptance verification against fresh `http://localhost:3000`**
   ```powershell
   node "D:\all c\Desktop\brixtonpower\artifacts\phase-09\verify-phase09.mjs"
   ```
   Outcome: exit `0` — **9/9 checks passed** (initial run missed `text: "\r"` on CDP synthetic `Enter` keyDown; adding `text`/`unmodifiedText` resolved it):
   - `PASS`: Invalid paths and mismatched prefixes return real HTTP `404` (`/service/nonexistent/`, `/products/nonexistent/`, `/products/square-nuts/`, `/service/brass-reducers/`)
   - `PASS`: `/service/square-nuts/` renders `4` type cards, `4` sections, `0` blank media boxes, `Fasteners Nuts` expanded, `productId: "grid-001"`
   - `PASS`: Accordion keyboard `ArrowDown` -> `accordion-trigger-bolts`, `Enter` expands (`"true"`), `Space` collapses (`"false"`)
   - `PASS`: Short enquiry validates empty inputs (`2` `role="alert"` errors, no preview notice) and valid submit displays explicit `"Preview only — not sent"` stating enquiry was `"not transmitted or stored"`
   - `PASS`: `/service/agricultural-pump-parts/` renders `4` text-only type cards, `0` blank media boxes, `Agro Parts` expanded
   - `PASS`: `/service/sprinkler-parts/` renders named enquiry-only fallback, `0` type cards, `0` sections, `0` blank media boxes, `productId: "grid-028"`
   - `PASS`: `/products/brass-reducers/` loads thumbnail cleanly, `4` type cards, `4` sections, `productId: "grid-049"`
   - `PASS`: Mobile `390px`: sidebar stacks below main content (`mainBottom: 2174`, `sideTop: 2214`, `stackedBelow: true`)
   - `PASS`: No horizontal overflow at `360`, `390`, `768`, `1024`, `1440`, `1920px` (`issues=[]`)

   Screenshots saved and visually inspected under `artifacts/phase-09/`:
   - `desktop-square-nuts.png` (`1440x900`)
   - `desktop-agricultural-pump-parts.png` (`1440x900`)
   - `desktop-sprinkler-parts.png` (`1440x900`)
   - `desktop-brass-reducers.png` (`1440x900`)
   - `phone-square-nuts.png` (`390x844`)

3. **Regression checks (build kit + backend)**
   ```powershell
   node "D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\verify.mjs"; Set-Location "D:\all c\Desktop\brixtonpower\backend"; npm run lint; npm test
   ```
   Outcome: exit `0` — kit verified; backend lint passed; backend tests `4/4` passed.

### Notes & Unverified Items

- **Variant photos:** Per-type variant images (seen on Square Nuts in screenshot `37th.png`) are not mapped in `fixtures/products.json` / `Images.csv`, so type cards omit image containers cleanly with zero blank boxes until individual variant photos are supplied.
- **Missing detail HTML:** `6` grid products (`Flange Nuts`, `Stoppers`, `Sprinkler Parts`, `Hose Connectors`, `Gas Valves`, `Rings`) remain empty in the fixture dataset and render the named enquiry-only fallback without fabricated specs.
- **Enquiry form backend:** Form submission stays in explicit local preview mode until backend persistence and email queueing connect in Phases 13–14.

### Outstanding Decisions (from `docs/Decisions.md`)

- Missing HTML specifications for the `6` empty grid records and per-variant photos for type cards (e.g., Square Nuts).
- Approved material grades, thread/dimensional options, tolerances, finishes, drawings, and MOQs if industrial specification tables are desired.
- Enquiry retention policy, destination mailbox, sender domain, and whether phone number should be optional on contact/detail forms.
- All earlier open decisions from Phases 01–08 remain open (catalogue/category approvals, `Brass Auto Parts`, `/service/brass-terminsal/` redirect, `97` archive-only routes, media replacements, font licensing, social/WhatsApp, homepage header mode, CMS/database/hosting, mobile acceptance criteria).

### Next Step

- Phase 10 (`D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\prompts\10-other-pages.md`). Stop after Phase 09.

---

## Phase 10 | About, articles, contact and remaining routes

- **Status:** Completed
- **Date:** 2026-12-27

### Scope Completed

- **Media & structured fixtures (`prepare-catalogue.mjs`, `content-adapter.test.js`):**
  - Cleaned and populated `frontend/public/media/about/` with the two verified About Us assets from `Recovered/` (case-exact match and dimensions verified against `Images.csv`):
    - `About-us-section.webp` (`838x560`)
    - `BRIXTON-POWER-PRIVATE-LIMITED_page-0001.webp` (`1755x1240`, authentic DPIIT Startup India Certificate of Recognition `DIPP223243`, incorporated `14-08-2025`, issued `26-09-2025`, valid until `13-08-2035`)
  - Excluded generic clipart (`Mission-e1759211475978.webp`) and unapproved team portraits.
  - Added `aboutAssets` (`2` entries) to `media-manifest.json` while keeping `totalAssets: 27` (`3` hero + `24` product) unchanged (`49` total files under `frontend/public/media/`).
  - Enriched `pages.aboutus` (`intro`, `roadmap`, `coreValues`, `recognition`, `legacy`, `benefits`, `teamApproved: false`), `pages.contactus` (`eyebrow`, `heading`, `mapEmbedUrl: null`), and `pages.blogs` (`eyebrow`, `heading`) directly from `fixtures/pages.json`.
- **Explicit article allowlist (`fixture-adapter.js`, `index.js`):**
  - Added and exported `ALLOWED_ARTICLE_SLUGS` (`Set` of the 4 verified original root article slugs) plus `getAllowedArticleSlugs()`.
  - Enforced the allowlist inside both `getPostBySlug()` and `frontend/src/app/(site)/[articleSlug]/page.js` (returning real HTTP `404` for any non-allowlisted or static-route slug).
- **Blogs & 4 original root articles (`/blogs/` and `/[articleSlug]/`):**
  - Replaced `/blogs/` shell with a balanced 2-column desktop/tablet (`1`-column mobile) grid of all 4 verified articles using `aspect-[1024/481]` cover frames matching the exact `2.13:1` natural aspect ratio (so baked-in text on `blog4-768x361.webp` stays uncropped), full titles, excerpts, and `"READ MORE"` links without unverified dates, authors, or comments.
  - Upgraded `/[articleSlug]/` with `generateMetadata()`, lead-in label formatting (purely typographic bolding without altering supplied wording), proper heading hierarchy (`<h1>` in `InnerBanner`, `<h2>`/`<h3>` in body), and a 3-card `"Related Articles"` section linking to the other 3 verified articles (`aspect-[1024/481]`) plus `"Back to Blogs"`.
- **About Us (`/aboutus/`):**
  - Replaced shell with 6 alternating `#FFFFFF` / `#FBF1EF` bands: Company Overview (with `About-us-section.webp` and `/products/` link), Vision & Mission cards, 4 numbered Core Values, DPIIT Startup India Recognition (metadata `<dl>` + `loading="eager"` uncropped certificate image in white bordered frame), 5-company Legacy grid (`Atul Casting Works`, `B D Enterprise`, `Nexfox Venture Pvt Ltd`, `Binal Shah Design Studio`, `Sastavala`), and 6 Advantage/Benefit cards. Omitted unapproved team block (`teamApproved: false`).
- **Contact Us (`/contactus/` & `ContactEnquiryForm.js`):**
  - Built 3 contact detail cards wired to `mailto:info@brixtonpower.in`, `tel:+919898967165`, and Jamnagar office address from `settings.contact`. Omitted map embed (`mapEmbedUrl: null` — no verified embed URL supplied).
  - Built accessible client-validated `ContactEnquiryForm` (`Full name`, `Email Address`, optional `Phone Number` preserving international format, `Subject`, `Message`) with explicit `<label htmlFor>`, `aria-invalid`, `aria-describedby`, `role="alert"` error messages, visible preview-mode notice, and `"Preview only — not sent"` (`role="status"`) on valid submit (zero fabricated success).
- **Visual QA polish applied after inspecting initial screenshots:**
  - Added `loading="eager"` on the DPIIT certificate image in `aboutus/page.js` so it never displays empty before scrolling.
  - Switched `/blogs/` desktop grid from `lg:grid-cols-3` (3+1 orphan) to balanced `md:grid-cols-2`, and updated blog cover ratios on `/blogs/` and `/[articleSlug]/` related cards from `aspect-[16/10]` to `aspect-[1024/481]` so `blog4-768x361.webp` text is uncropped.

### Inferred Layout Choices (No Reference Screenshots Supplied)

- No screenshots for `/aboutus/`, `/blogs/`, `/contactus/`, or individual article bodies were provided in `To_Build/`; layouts were inferred from the site's approved Phase 03–07 design system (`#FFFFFF` / `#FBF1EF` alternating bands, `1200px` `.site-container`, rounded cards, brand pills, `Plus Jakarta Sans` fallback):
  - **About Us:** 2-column intro split, 2-column Vision/Mission cards, 4-column Core Values grid, 5/7 split for DPIIT certificate metadata + framed scan, 3-column 5-card Legacy grid, 3-column 6-card Advantages grid.
  - **Blogs:** Balanced 2×2 desktop/tablet article grid matching the `1024x481` cover ratio with excerpts and `"READ MORE"` links.
  - **Article Detail:** Single-column `max-w-4xl` reader layout with cover image, formatted lead-in labels, and 3-column `"Related Articles"` band below.
  - **Contact Us:** 3-column top contact cards over a centered `max-w-4xl` 2-row/2-column enquiry form card with no map section.

### Files Created / Modified

- Modified: `frontend/scripts/prepare-catalogue.mjs`
- Modified: `frontend/src/lib/content/generated/catalogue-fixture.json` (regenerated)
- Modified: `frontend/src/lib/content/generated/media-manifest.json` (regenerated)
- Created: `frontend/public/media/about/About-us-section.webp`
- Created: `frontend/public/media/about/BRIXTON-POWER-PRIVATE-LIMITED_page-0001.webp`
- Modified: `frontend/src/lib/content/fixture-adapter.js`
- Modified: `frontend/src/lib/content/index.js`
- Modified: `frontend/tests/content-adapter.test.js`
- Modified: `frontend/src/app/(site)/aboutus/page.js`
- Modified: `frontend/src/app/(site)/blogs/page.js`
- Modified: `frontend/src/app/(site)/[articleSlug]/page.js`
- Created: `frontend/src/components/forms/ContactEnquiryForm.js`
- Modified: `frontend/src/app/(site)/contactus/page.js`
- Created: `artifacts/phase-10/verify-phase10.mjs` (private QA script)
- Created: `artifacts/phase-10/verification-report.json` (private QA report)
- Created: `artifacts/phase-10/*.png` (8 screenshots; gitignored private QA evidence)

### Exact Windows PowerShell Commands & Verified Outcomes

1. **Regenerate catalogue & About assets + run unit tests**
   ```powershell
   Set-Location frontend; npm run prepare:content; if ($LASTEXITCODE -eq 0) { npm test }
   ```
   Outcome: exit `0` — `Prepared 50 products (44 populated, 6 empty), 8 categories, 4 posts, 27 reviewed media files (3 hero, 24 product), 147 reconciliation rows, 0 unmatched blocks.` (`+2` About assets = `49` files in `public/media/`); `9/9` unit tests passed (including `ALLOWED_ARTICLE_SLUGS` blocking static slugs and unknown slugs).

2. **CDP acceptance verification against fresh `http://localhost:3000`**
   ```powershell
   node artifacts/phase-10/verify-phase10.mjs
   ```
   Outcome: exit `0` — **20/20 checks passed** (initial pass was `19/20` due to lazy-loaded certificate image below fold; resolved by `loading="eager"` + scroll-before-capture):
   - `PASS`: Static routes HTTP `200` (`/aboutus/`, `/blogs/`, `/contactus/`, `/products/`) — zero collision with `[articleSlug]`
   - `PASS`: Unknown root slug `/nonexistent-article-check/` returns HTTP `404`
   - `PASS`: All 4 root article routes return HTTP `200`, render `<h1>`, loaded cover image, 3 related article links (excluding self), and `"Back to Blogs"` link
   - `PASS`: `/aboutus/` renders `About Us`, Vision, Mission, Core Values, `DIPP223243`, loaded `About-us-section.webp` and `BRIXTON-POWER-PRIVATE-LIMITED_page-0001.webp`, `5` legacy cards, `6` benefit cards, `0` `/team/` links
   - `PASS`: `/blogs/` renders all `4` verified articles, all covers loaded, zero fake metadata
   - `PASS`: `/contactus/` renders `mailto:info@brixtonpower.in`, `tel:+919898967165`, Jamnagar office address, `0` map `<iframe>`s, and `5` labeled inputs (`name`, `email`, `phone`, `subject`, `message`)
   - `PASS`: Empty submit displays `4` required field `role="alert"` errors and no preview notice; invalid email + phone displays `2` format errors; valid submit displays `"Preview only — not sent"` (no fabricated success)
   - `PASS`: Zero horizontal overflow at `360`, `390`, `768`, `1024`, `1440`, `1920px` across `/aboutus/`, `/blogs/`, article detail, and `/contactus/`

   Screenshots saved and visually inspected under `artifacts/phase-10/`:
   - `aboutus-desktop-1440.png` (`1440x900`) & `aboutus-mobile-390.png` (`390x844`)
   - `blogs-desktop-1440.png` (`1440x900`) & `blogs-mobile-390.png` (`390x844`)
   - `article-desktop-1440.png` (`1440x900`) & `article-mobile-390.png` (`390x844`)
   - `contactus-desktop-1440.png` (`1440x900`) & `contactus-mobile-390.png` (`390x844`)

3. **Final frontend tests, lint, and production build**
   ```powershell
   Set-Location frontend; npm test; if ($LASTEXITCODE -eq 0) { npm run lint }; if ($LASTEXITCODE -eq 0) { npm run build }
   ```
   Outcome: exit `0` — `9/9` tests passed; ESLint `0` errors / `0` warnings; Next.js `16.5.3` Turbopack production build succeeded (same pre-existing non-blocking dynamic `fs.readFileSync(options.fixturePath)` warning in `fixture-adapter.js`).

4. **Regression checks (backend + build kit)**
   ```powershell
   Set-Location backend; npm run lint; if ($LASTEXITCODE -eq 0) { npm test }
   node "D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\verify.mjs"
   ```
   Outcome: exit `0` — backend lint passed; backend tests `4/4` passed; `Kit verified. 50 cards, 44 detail texts, 24 image matches, 8 categories, 3 slides, 56 screenshots, 150 assets, 18 prompts.`

### Outstanding Legacy Routes Inventory (`97` non-grid rows in `reconciliation.csv`)

- **Implemented (`17`):** `/` (`1`), static pages `/aboutus/`, `/blogs/`, `/contactus/`, `/products/` (`4`), 4 allowlisted root articles (`4`), and 8 `/product-category/[slug]/` archives (`8`).
- **Handled by Phase 08 dynamic pagination (`5`):** `/product-category/brass-hardware-parts/page/2/` (valid HTTP `200`); 4 empty legacy `page/2/` URLs (`brass-auto-parts`, `brass-electric-parts`, `fasteners-nuts`, `sanitary-parts` — intentionally `404`).
- **Unapproved / Outstanding (`75`):**
  - Misc redirects & empty/taxonomy routes (`3`): `/about/` (`Redirect` -> candidate for `301` to `/aboutus/`), `/blog/` (`Empty` -> candidate for `301` to `/blogs/`), `/category/uncategorized/` (`Present`).
  - Legacy typo category & product prefix (`2`): `/product-category/enginerring-parts/` (`Present`), `/proudcts/brass-forging-parts/` (`Present`).
  - Legacy missing taxonomy (`1`): `/service-category/brass-fasteners/` (`Present`, legacy 404).
  - Legacy `/service/` archive, pagination & redirects (`8`): `/service/`, `/service/page/2/`, `/service/page/3/`, `/service/page/11/`, `/service/bathroom-fittings/` (`Redirect`), `/service/connectors/` (`Redirect`), `/service/valves/` (`Redirect`), `/service/silver-golden-brass-sanitary-male-female-parts/` (`Redirect`).
  - Unapproved team profile pages (`3`): `/team/atul-gosrani-2/`, `/team/darshan-gosrani/`, `/team/hemlata-gosrani-2/` (omitted pending owner sign-off).
  - Non-grid extra `/products/*` pages (`58`): tracked individually in `artifacts/phase-02/reconciliation.csv` (lines `26–79` and `81–84`), kept unapproved/not routed until reviewed.

### Full Frontend Review Summary (Phases 03–10, Pre-Backend Gate)

- **Shared shell (Phase 03):** Brand tokens, `1.svg`/`2.svg`, `Plus Jakarta Sans` fallback, configurable minimal/full homepage header with accessible nav, Products menu, mobile drawer with Escape/scroll-lock/focus return, `InnerBanner`, `Breadcrumbs`, `ContactStrip`, 4-column `Footer`, `FloatingActions`.
- **Homepage (Phases 04–07):** 3-slide `HeroCarousel` (keyboard/touch/pause/reduced-motion), 5 featured category tiles, company collage + deferred YouTube modal + SSR final counters (`60+`, `1,000+`, `20+`), 4 benefits with `YBPL.webp`, 5-item industry strip, 3 home blog previews (no fake metadata).
- **Catalogue (Phases 08–09):** `/products/` (`?category=`) and `/product-category/[slug]/` (+ `/page/[number]/`, 12/page, Back/refresh state, bounds checks), shared `ProductDetailView` for `/service/[slug]/` and `/products/[slug]/` with accessible accordion, preview-only short enquiry form, and named enquiry-only fallback for the 6 empty records.
- **Inner & article pages (Phase 10):** `/aboutus/` (verified DPIIT certificate, legacy, values, advantages), `/blogs/`, 4 allowlisted root articles with related links, `/contactus/` with preview-only 5-field enquiry form and no unverified map.
- **Verified frontend baseline:** `9/9` unit tests, ESLint `0` errors / `0` warnings, `next build` clean (1 expected Turbopack dynamic-`fs` warning in dev-only `fixture-adapter.js`), zero horizontal overflow across `360–1920px`, zero fabricated form success/specs/metadata, and clean separation of `frontend/` from `backend/` (`4/4` tests).
- **Minor visual note:** In full-page CDP screenshots captured right after scrolling down/up, `position: fixed` elements (`FloatingActions`, Next.js dev badge) and `position: sticky` header appear at the scrolled snapshot offset (standard Chromium `captureBeyondViewport` + `scroll-behavior: smooth` artifact; verified cleanly at `y=0` in initial captures).

### Outstanding Decisions (from `docs/Decisions.md`)

- Whether to add permanent `301` redirects for `/about/` -> `/aboutus/`, `/blog/` -> `/blogs/`, and legacy `/service/` redirects.
- Whether to retain and publish `/team/*` profiles (`Atul Gosrani`, `Darshan Gosrani`, `Hemlata Gosrani`) with approved bios/photos.
- Verified Google Maps embed URL or latitude/longitude for `/contactus/` (if a map is desired).
- Whether `Phone Number` on `/contactus/` should remain optional or become required.
- Approval/disposition of the `58` non-grid `/products/*` extra routes and `/product-category/enginerring-parts/` + `/proudcts/brass-forging-parts/` typos.
- Review of baked-in text cover (`blog4-768x361.webp`) and missing list items under `"Our Industrial Legacy:"` / `"Industries Benefiting from Brass Components:"` in two blog articles.
- All earlier open decisions from Phases 01–09 remain open (CMS vs developer-managed content, MongoDB vs MySQL, hosting/mailbox/DNS, `Circular Std` font license, social URLs, WhatsApp business confirmation, homepage header mode, `Brass Auto Parts`, missing HTML for 6 grid items, variant photos, spec tables, mobile design sign-off).

### Next Step

- Phase 11 (`D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\prompts\11-backend-data.md`). Stop after Phase 10.

---

## Phase 11 | Express persistence and seed strategy

- **Status:** Completed
- **Date:** 2026-12-28

### Agreed Decisions Applied

- **Database:** MongoDB via `mongoose` (`^9.13.7`), following `AGENTS.md` and `docs/Architecture.md` defaults (no owner override to MySQL).
- **Content strategy (no CMS requested):** Per `docs/Architecture.md` and Build Kit `README.md` (steps `01–14` default; `15–16` require a CMS decision), approved public catalogue content stays in versioned JSON (`backend/data/approved/catalogue.json`, committed to Git) and MongoDB persists enquiries (with embedded `mailJob` fields for single-document atomic writes in Phase 13). No dual editable sources of truth were created.
- **Preview isolation:** Draft/unapproved preview content is written only to gitignored `backend/data/preview/catalogue.json` (`datasetStage: "preview"`), and `NODE_ENV=production` rejects `ALLOW_PREVIEW_CONTENT=true`, preview/fixture `CATALOGUE_FILE` paths, `dev`/`test`/`preview` DB names, `MAIL_MODE=capture`, and `@example.test`/`@example.com` addresses.
- **Raw HTTrack protection:** The importer explicitly rejects `.html`/`.htm`/`.php` dumps and directories containing `hts-log.txt`, `hts-cache`, `wp-content`, `wp-includes`, `wp-json`, or `WordPress-Clone`.

### Scope Completed

- **Dependencies & config:** Installed `mongoose` (`^9.13.7`) and dev dependency `mongodb-memory-server` (`^12.1.0`) in `backend/`; ignored `backend/data/preview/` (`data/preview/`) in root and backend `.gitignore`; expanded `backend/.env.example` and local `backend/.env` with `NODE_ENV`, `DB_CONNECT_TIMEOUT_MS`, `SHUTDOWN_TIMEOUT_MS`, `ALLOW_PREVIEW_CONTENT`, and `CATALOGUE_FILE`.
- **Validated env config (`backend/src/config/env.js`):** Implemented `ConfigValidationError` (`code: "INVALID_CONFIG"`), `extractDatabaseName`, `redactMongoUri`, and `getEnv` validating `NODE_ENV`, `PORT` (`1..65535`), bare `APP_ORIGIN`, `JSON_BODY_LIMIT` (max `1mb`), `MONGODB_URI` (explicit required in `server.js` startup and `production`, test DB isolation requiring `_test$`/`^brixton_test`, production blocking `dev`/`test`/`preview` DB names), timeouts, `ALLOW_PREVIEW_CONTENT`, `CATALOGUE_FILE`, and mail settings.
- **Database lifecycle & readiness (`backend/src/config/db.js`, `src/middleware/requestId.js`, `src/middleware/errors.js`, `src/app.js`, `src/server.js`):**
  - Disabled Mongoose command buffering (`bufferCommands: false`) and enabled `strictQuery: true`.
  - Added `assertTestDatabaseUri`, `connectDatabase` (redacting credentials on error), `disconnectDatabase`, and `checkDatabaseReadiness` (ping with timeout, zero leaked credentials/stack traces).
  - Added safe `x-request-id` middleware, centralized `AppError`/JSON error handlers, and `GET /api/v1/ready` (`200` when DB and catalogue store are up; `503 SERVICE_UNAVAILABLE` when either is down). Kept `GET /api/v1/health` contract intact and `src/app.js` importable without opening a listener.
  - Added `startServer()` in `src/server.js` with active TCP socket tracking, bounded idle/forced close, Mongoose disconnect, and `SIGINT`/`SIGTERM` handlers.
- **Enquiry persistence (`backend/src/modules/enquiries/`):**
  - `enquiry.model.js`: Mongoose schema matching `docs/Architecture.md` contract (`id`, `source` enum `product`/`category`/`contact`, trimmed/capped `email`/`name`/`phone`/`subject`/`message`, `productId`, `categorySlug`, `productNameSnapshot`, `status`, `deliveryStatus`, unique `idempotencyKey`, `payloadHash`, embedded `mailJob`, UTC `timestamps`), source-specific validation hook, and indexes.
  - `enquiry.repository.js`: `computeEnquiryPayloadHash` and `createEnquiryRepository` supporting idempotent retries (returns `{ enquiry, created: false }` for identical payload) and `409 IDEMPOTENCY_CONFLICT` when reusing a key with a changed body.
- **Contract validation, catalogue store & dry-run importer (`backend/src/modules/catalogue/` & `backend/scripts/`):**
  - `catalogueSchema.js`: validates `settings`, `pages`, `categories`, `products`, `posts`, `Image` (`/media/...`, no traversal/local paths), canonical slash-wrapped `legacyPath`, publication rules (`published` requires `approved: true` and no blocking flags), and media reference collection.
  - `catalogueStore.js`: enforces stage isolation and filters public reads to `approved === true && status === "published"` when outside preview mode.
  - `importer.js`: HTTrack guard, normalized JSON/fixtures loader, deterministic `approvalFlags`, batch & cross-ID duplicate detection (allowing identical `slug` across `/service/` vs `/products/` prefixes), `UNKNOWN_CATEGORY` / `UNAPPROVED_CATEGORY` checks, case-exact disk media verification, missing-media report, no-deletion merge preserving unrelated records byte-for-byte, and atomic writes skipped when no changes exist.
  - `scripts/seed.js`, `scripts/validate-content.js`, `scripts/check-syntax.js` (syntax + zero-comment + no-TS check across `src/`, `scripts/`, `tests/`).
- **Versioned approved catalogue:** Generated `backend/data/approved/catalogue.json` (`datasetStage: "approved"`, `0` records because none of the `67` recovered records have owner approval yet). Preview data generated separately in gitignored `backend/data/preview/catalogue.json`.
- **Isolated test DB note (Windows 10):** Cached `mongod-x64-win32-8.3.16.exe` (also `mongodb-memory-server@12.1.0` default) fails on Windows `10.0.19045.0` with exit `-1073741511` / `0xC0000139` (`STATUS_ENTRYPOINT_NOT_FOUND`: missing `GetProcessWorkingSetSize` in `api-ms-win-core-memory-l1-1-1.dll`) despite VC++ runtime `v14.51.36247.00`. Fetched and CRC32/MD5-verified official MongoDB `7.0.16` LTS `mongod.exe` (`24.2 MB` Range extraction, `crc32: 5171400`, `md5: 00b98321e2a4a000ec01342a2725e29e`) into `~/.cache/mongodb-binaries/mongod-x64-win32-7.0.16.exe` with `.md5` sidecar, and updated `backend/tests/helpers/testDb.js` to auto-select a working cached binary (and honor optional `MONGODB_TEST_URI`).

### Files Created / Modified

- Modified: `.gitignore`, `README.md`, `PROGRESS.md`
- Modified: `backend/.gitignore`, `backend/.env.example`, `backend/.env` (gitignored), `backend/package.json`, `backend/package-lock.json`
- Modified: `backend/src/config/env.js`, `backend/src/app.js`, `backend/src/server.js`
- Created: `backend/src/config/db.js`
- Created: `backend/src/middleware/requestId.js`, `backend/src/middleware/errors.js`
- Created: `backend/src/modules/catalogue/catalogueSchema.js`, `backend/src/modules/catalogue/catalogueStore.js`, `backend/src/modules/catalogue/importer.js`
- Created: `backend/src/modules/enquiries/enquiry.model.js`, `backend/src/modules/enquiries/enquiry.repository.js`
- Created: `backend/scripts/seed.js`, `backend/scripts/validate-content.js`, `backend/scripts/check-syntax.js`
- Created: `backend/data/approved/catalogue.json` (versioned approved store)
- Created (gitignored): `backend/data/preview/catalogue.json`
- Created: `backend/tests/unit/env.test.js`, `backend/tests/unit/importer.test.js`, `backend/tests/helpers/testDb.js`, `backend/tests/integration/persistence-and-lifecycle.test.js`
- Created (gitignored): `artifacts/phase-11/` (`dry-run-approved-report.json`, `apply-approved-report.json`, `apply-preview-report.json`, `apply-preview-second-run-report.json`, `fetch-mongod-7.mjs`, `gravitas/{policy-decision.json,contract.json,evidence.json}`)

### Exact Windows PowerShell Commands & Verified Outcomes

1. **Backend dependencies**
   ```powershell
   Set-Location "d:\all c\Desktop\brixtonpower\backend"; npm install mongoose; if ($LASTEXITCODE -eq 0) { npm install --save-dev mongodb-memory-server }
   ```
   Outcome: exit `0` — added `mongoose@^9.13.7` (18 pkgs) and `mongodb-memory-server@^12.1.0` (36 pkgs), `0` vulnerabilities.

2. **Importer dry-run, approved apply, validation, and double preview apply**
   ```powershell
   Set-Location "d:\all c\Desktop\brixtonpower\backend"
   node scripts/seed.js --dry-run --stage approved --report "../artifacts/phase-11/dry-run-approved-report.json"
   node scripts/seed.js --stage approved --apply --report "../artifacts/phase-11/apply-approved-report.json"
   npm run validate:content
   node scripts/seed.js --stage preview --apply --report "../artifacts/phase-11/apply-preview-report.json"
   node scripts/seed.js --stage preview --apply --report "../artifacts/phase-11/apply-preview-second-run-report.json"
   ```
   Outcome: all exit `0`:
   - Approved dry-run: `wroteTarget: false`, `sourceCounts: { settings: 1, pages: 4, categories: 8, products: 50, posts: 4 }`, `withheldUnapproved: { settings: 1, pages: 4, categories: 8, products: 50, posts: 4 }`, `fatalErrorCount: 0`, `duplicateErrorCount: 0`, `categoryErrorCount: 0`, `unresolvedCount: 67`.
   - Approved apply + `validate:content`: `valid: true` (`stage: "approved"`, `0` draft records published).
   - Preview apply Run 1: `wroteTarget: true`, created `1` settings, `4` pages, `8` categories, `50` products, `4` posts.
   - Preview apply Run 2: `wroteTarget: false`, `created: 0`, `updated: 0`, `unchanged: { settings: 1, pages: 4, categories: 8, products: 50, posts: 4 }`.

3. **Fetch verified MongoDB 7.0.16 test binary (Windows 10 compatibility)**
   ```powershell
   node "d:\all c\Desktop\brixtonpower\artifacts\phase-11\fetch-mongod-7.mjs"
   ```
   Outcome: exit `0` — `db version v7.0.16`, `compressedBytes: 25401286`, `uncompressedBytes: 64233472`, `crc32: "5171400"`, `md5: "00b98321e2a4a000ec01342a2725e29e"`.

4. **Backend lint, full unit + integration tests, and preview validation**
   ```powershell
   Set-Location "d:\all c\Desktop\brixtonpower\backend"; npm run lint; if ($LASTEXITCODE -eq 0) { npm test }; if ($LASTEXITCODE -eq 0) { node scripts/validate-content.js --file data/preview/catalogue.json --stage preview }
   ```
   Outcome: exit `0`:
   - `Syntax and zero-comment checks passed on 19 JS files.`
   - `tests 20 / suites 4 / pass 20 / fail 0 / cancelled 0 / skipped 0 / duration_ms 1494.4958`:
     - `env.test.js` (`6/6`): defaults, invalid `NODE_ENV`/`PORT`/`APP_ORIGIN`/`JSON_BODY_LIMIT`, missing/malformed `MONGODB_URI`, test/prod DB isolation, production preview/mail blocks, DB name extraction & URI credential redaction.
     - `health.test.js` (`4/4`): existing foundation checks unchanged.
     - `importer.test.js` (`5/5`): HTTrack rejection, dry-run non-mutating report, duplicate/cross-ID/`UNKNOWN_CATEGORY` checks, equal slug across `/service/` and `/products/` prefixes, preview isolation in `catalogueStore`.
     - `persistence-and-lifecycle.test.js` (`5/5`): DB-down `503` vs DB-up `200` on `/api/v1/ready` (zero leaked credentials), Enquiry persistence (`product`/`category`/`contact`) + idempotency retry & `409` conflict, importer run twice preserving unrelated catalogue & MongoDB enquiry records byte-for-byte with `0` duplicates, real fixture dry-run counts, clean `SIGTERM` HTTP + Mongoose shutdown (`listening: false`, `readyState: 0`).
   - Preview validation: `valid: true` (`hasSettings: true`, `pages: 4`, `categories: 8`, `products: 50`, `posts: 4`, `mediaReferences: 54`).
   (First run of `persistence-and-lifecycle.test.js` failed only on `PORT: "0"` rejected by strict `PORT` validator; updated test to pass `PORT: "5000"` + `envOverrides: { port: 0 }`.)

5. **Regression checks (Build Kit + Frontend)**
   ```powershell
   node "D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\verify.mjs"; if ($LASTEXITCODE -eq 0) { Set-Location "d:\all c\Desktop\brixtonpower\frontend"; npm test }; if ($LASTEXITCODE -eq 0) { npm run lint }; if ($LASTEXITCODE -eq 0) { npm run build }
   ```
   Outcome: exit `0` — `Kit verified. 50 cards, 44 detail texts, 24 image matches, 8 categories, 3 slides, 56 screenshots, 150 assets, 18 prompts.`; frontend `9/9` tests passed; ESLint `0` errors/warnings; Next.js `16.5.3` Turbopack build succeeded (same pre-existing dynamic `fs.readFileSync(options.fixturePath)` warning in `fixture-adapter.js`).

### Importer Counts, Unresolved Records & Missing-Media Summary (`dry-run-approved-report.json`)

- **Source records scanned:** `67` total (`1` settings, `4` pages, `8` categories, `50` products, `4` posts).
- **Unresolved records (`67`, all withheld from `approved/catalogue.json`):**
  - `unapproved-draft`: `67`
  - `missing-variant-images`: `44` (all populated products with `types[]` lack per-variant images)
  - `missing-image`: `21` products
  - `thumbnail-only`: `19` products (`300x141` only)
  - `no-image-tag`: `5` products
  - `missing-detail-html`: `6` products (blocking publish)
  - `provisional-name`: `6` products (blocking publish)
  - `unverified-publish-date`: `4` posts
  - `category-review`: `1` (`Electric Terminals` under `brass-auto-parts`)
  - `spelling-review`: `1` (`Brass Terminsal` / `/service/brass-terminsal/`)
  - `baked-in-banner-cover`: `1` (`blog4-768x361.webp`)
- **Missing-media report (`54` media references checked):**
  - `missingFilesOnDisk`: `0` (all referenced `/media/...` files exist case-sensitively under `frontend/public/media/`)
  - `productsMissingPrimaryImage`: `26` (`21` missing + `5` no image tag)
  - `productsThumbnailOnly`: `19`
  - `productsMissingVariantImages`: `44`
  - `postsMissingCover`: `0`
  - `flaggedMedia`: `6` (`blog4-768x361.webp` baked-in banner; `32595-1_converted.webp` and `2148816428-1_converted.webp` subject mismatches + `200px`; `image-106_converted.webp` RMS watermark + `200px`; `132625-1_converted.webp` and `image-107_converted.webp` `200px` low-res)

### Outstanding Decisions (from `docs/Decisions.md`)

- Confirm final choice of **developer-managed versioned JSON vs staff CMS/admin panel** (if CMS is approved, Phases 15–16 and MongoDB models for products/categories/posts/pages/settings will be added).
- Confirm MongoDB hosting provider, backup plan, and production `MONGODB_URI` (via host secret settings, never in repo).
- Owner approval/sign-off for all `67` unresolved records before promoting records into `backend/data/approved/catalogue.json`.
- Missing HTML for `6` empty grid products, `26` missing / `19` thumbnail-only product photos, `44` variant image sets, and replacement of the `6` flagged media files.
- Verified blog publication dates, `Brass Auto Parts` assignment, `/service/brass-terminsal/` redirect, `75` unapproved legacy routes (`reconciliation.csv`), `Circular Std` font license, social/WhatsApp URLs, homepage header mode, marketing claims (`60+`), destination mailbox/sender domain/DNS, and mobile acceptance criteria.

### Next Step

- Phase 12 (`D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\prompts\12-backend-api.md`). Stop after Phase 11.

---

## Phase 12 | Public content endpoints

- **Status:** Completed
- **Date:** 2026-12-28

### Scope Completed

- **Repository cache & malformed URL handling:**
  - Updated `backend/src/modules/catalogue/catalogueStore.js` with `(mtimeMs, size)` caching around `loadAndValidate()` (clearing cache immediately on missing/corrupt/unapproved files so outages fail cleanly with `CATALOGUE_MISSING` / `CATALOGUE_INVALID_JSON` / isolation errors).
  - Updated `backend/src/middleware/errors.js` to return `400 MALFORMED_REQUEST` with `requestId` for `URIError` (malformed percent-encoded URLs).
- **Public field allowlists (`backend/src/modules/content/publicContent.projection.js`):**
  - Explicit projection functions for `settings`, `pages` (base keys + per-page allowlist for `home`, `aboutus`, `contactus`, `blogs`), `categories`, `products` (summary vs detail), `posts` (summary vs detail), `team`, and `image`.
  - Strips internal fields (`approved`, `approvalFlags`, `sourceBlocks`, and any unallowlisted keys).
  - Omits `overview`, `types`, and `sections` from `GET /api/v1/products` summaries and `bodyBlocks` from `GET /api/v1/posts` summaries; includes full blocks on detail routes.
- **Boundary validation (`backend/src/modules/content/publicContent.validation.js`):**
  - Validates and bounds query keys (rejects unknown and repeated/array parameters), `page` (`1..10000`), `limit` (default `50` products / `9` posts, capped at `100`), `sort` (`order`/`name` for products; `newest`/`oldest` for posts), `category` slug, `page` key, `slug`, and product route `prefix` allowlist (`service` or `products`). Throws `422 VALIDATION_ERROR` with structured `fields`.
- **Service, routes & mount (`publicContent.service.js`, `publicContent.routes.js`, `src/app.js`):**
  - Implemented `GET /api/v1/settings`, `/pages/:key`, `/categories`, `/products`, `/products/:prefix/:slug`, `/posts`, `/posts/:slug`, and `/team/:slug`.
  - Enforces published-only filtering (`status === "published" && approved === true`, hiding products in draft categories and unapproved team profiles) outside preview mode; sets `Cache-Control: no-store` when `includePreview === true`.
  - Recomputes category `productCount` dynamically from visible products only.
  - Resolves exact `/${prefix}/${slug}/` lookup paths so identical slugs under `/service/` and `/products/` resolve independently.
  - Blocks reserved root slugs (`aboutus`, `blogs`, `contactus`, `products`, `service`, `product-category`, `team`, `admin`, `api`) on `GET /api/v1/posts/:slug`.
  - Maps repository failures to `503 SERVICE_UNAVAILABLE` with `requestId`, zero stack traces, zero file paths, and zero fixture fallback.
- **Integration & parity tests (`backend/tests/integration/public-content-api.test.js`):**
  - Covers `200`, `400`, `422`, `404`, `503` (missing, corrupt, and preview-in-production files), pagination/sorting/limit capping, unpublished blocking, same slug across `/service/` and `/products/`, allowlist stripping, `Cache-Control: no-store` in preview mode, and deep-equality parity against `frontend/src/lib/content/fixture-adapter.js` (settings, 4 pages, 8 categories, 50 products + category totals, `service/square-nuts`, `products/brass-reducers`, 4 posts, and all 4 allowlisted article details).
- **HTTP documentation & sample captures:**
  - Added `docs/API-Examples.md` with Windows PowerShell/`curl.exe` commands and real observed responses (`200`, `400`, `422`, `404`, `503`).
  - Updated `README.md` with link to `docs/API-Examples.md`.
  - Captured raw sample responses in gitignored `artifacts/phase-12/endpoint-samples.json` and Gravitas records in `artifacts/phase-12/gravitas/`.
  - `frontend/` was left untouched per scope (frontend switch happens in Phase 14).

### Files Created / Modified

- Modified: `backend/src/modules/catalogue/catalogueStore.js`
- Modified: `backend/src/middleware/errors.js`
- Modified: `backend/src/app.js`
- Created: `backend/src/modules/content/publicContent.projection.js`
- Created: `backend/src/modules/content/publicContent.validation.js`
- Created: `backend/src/modules/content/publicContent.service.js`
- Created: `backend/src/modules/content/publicContent.routes.js`
- Created: `backend/tests/integration/public-content-api.test.js`
- Created: `docs/API-Examples.md`
- Modified: `README.md`
- Modified: `PROGRESS.md`
- Created (gitignored): `artifacts/phase-12/endpoint-samples.json`, `artifacts/phase-12/gravitas/{policy-decision.json,contract.json,evidence.json}`

### Exact Windows PowerShell Commands & Verified Outcomes

1. **Backend lint, full test suite, and approved content validation**
   ```powershell
   Set-Location "d:\all c\Desktop\brixtonpower\backend"; npm run lint; if ($LASTEXITCODE -eq 0) { npm test }; if ($LASTEXITCODE -eq 0) { npm run validate:content }
   ```
   Outcome: exit `0`:
   - `Syntax and zero-comment checks passed on 24 JS files.`
   - `tests 25 / suites 5 / pass 25 / fail 0 / cancelled 0 / skipped 0 / duration_ms 27678.315`:
     - `persistence-and-lifecycle.test.js`: `5/5`
     - `public-content-api.test.js`: `5/5` (all Phase 12 acceptance checks + `fixture-adapter.js` deep-equality parity)
     - `env.test.js`: `6/6`
     - `health.test.js`: `4/4`
     - `importer.test.js`: `5/5`
   - `validate:content`: `valid: true` (`approved/catalogue.json`, `0` records).
   (Non-blocking `MODULE_TYPELESS_PACKAGE_JSON` warning appeared only when the backend parity test dynamically imported `frontend/src/lib/content/fixture-adapter.js`, matching Phase 02.)

2. **Live HTTP sample capture**
   ```powershell
   Set-Location "d:\all c\Desktop\brixtonpower\backend"; node --input-type=module -e "..."
   ```
   Outcome: exit `0` — captured real responses for `/health`, `/settings`, `/categories`, `/products?category=bolts&page=1&limit=2`, `/products/service/square-nuts`, `/products/products/brass-reducers`, `/posts?page=1&limit=2`, `/products?page=0` (`422`), `/products/admin/square-nuts` (`422`), `/posts/%E0%A4%A` (`400`), production empty `/settings` (`404`), `/ready` with DB down (`503`), and missing-file `/products` (`503`) into `artifacts/phase-12/endpoint-samples.json`.

3. **Build kit & frontend regression checks**
   ```powershell
   node "D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\verify.mjs"; if ($LASTEXITCODE -eq 0) { Set-Location "d:\all c\Desktop\brixtonpower\frontend"; npm test }; if ($LASTEXITCODE -eq 0) { npm run lint }; if ($LASTEXITCODE -eq 0) { npm run build }
   ```
   Outcome: exit `0` — `Kit verified. 50 cards, 44 detail texts, 24 image matches, 8 categories, 3 slides, 56 screenshots, 150 assets, 18 prompts.`; frontend `9/9` tests passed; ESLint `0` errors/warnings; Next.js `16.5.3` Turbopack build succeeded in `25.4s` (same pre-existing dynamic `fs.readFileSync(options.fixturePath)` warning in `fixture-adapter.js`).

### Outstanding Decisions (from `docs/Decisions.md`)

- Owner approval/sign-off for the `67` unresolved records before promoting them into `backend/data/approved/catalogue.json` (currently empty so production endpoints return `404`/`[]` cleanly rather than leaking drafts).
- Confirm CMS vs developer-managed versioned JSON, MongoDB hosting/backup plan, `teamApproved` status for `/api/v1/team/:slug`, `Brass Auto Parts` assignment, `/service/brass-terminsal/` redirect, `75` unapproved legacy routes, missing HTML for `6` empty products, media replacements (`26` missing, `19` thumbnail-only, `44` missing variant sets, `6` flagged assets), verified blog dates, font license, social/WhatsApp URLs, homepage header mode, marketing claims (`60+`), destination mailbox/sender domain/DNS, and mobile acceptance criteria.

### Next Step

- Phase 13 (`D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\prompts\13-enquiries.md`). Stop after Phase 12.

---

## Phase 13 | Persist requests and deliver notifications

- **Status:** Completed
- **Date:** 2026-12-28

### Scope Completed

- **Dependency & env configuration (`backend/package.json`, `src/config/env.js`, `.env.example`, `.env`):**
  - Installed `nodemailer` (`0` vulnerabilities).
  - Generalized body limit validation (`JSON_BODY_LIMIT` max `1mb`, tighter `ENQUIRY_BODY_LIMIT` default `16kb` / max `64kb`) and added validated defaults for `ENQUIRY_RATE_LIMIT_WINDOW_MS` (`900000`), `ENQUIRY_RATE_LIMIT_MAX` (`10`), `MAIL_MAX_ATTEMPTS` (`5`), `MAIL_LEASE_MS` (`30000`), `MAIL_RETRY_BASE_MS` (`5000`), and `MAIL_WORKER_INTERVAL_MS` (`5000`).
- **Anti-spam, rate limiting & strict validation (`src/middleware/rateLimit.js`, `src/modules/enquiries/enquiry.validation.js`):**
  - Bounded in-memory rate limiter setting `RateLimit-*` and `Retry-After` headers and returning `429 RATE_LIMITED`.
  - Origin/Referer verification against `APP_ORIGIN` (mandatory in production; `403 FORBIDDEN_ORIGIN` on mismatch or missing prod origin).
  - Enforced `Content-Type: application/json` (`415 UNSUPPORTED_MEDIA_TYPE`), tighter `16kb` body limit on `/api/v1/enquiries` (`413 PAYLOAD_TOO_LARGE`), `Idempotency-Key` header format (`8–128` safe chars), strict payload field allowlist (blocking arbitrary recipients like `to`/`cc`/`bcc`), empty honeypot (`website`), international phone validation (`6–32` chars, min `6` digits), required fields per `source` (`product`, `category`, `contact`), and control/line-break rejection on all header-adjacent fields.
- **Reference resolution, atomic persistence & idempotency (`publicContent.service.js`, `enquiry.model.js`, `enquiry.repository.js`, `enquiry.service.js`, `enquiry.routes.js`):**
  - Added `findVisibleProductById` and `findVisibleCategoryBySlug` on `publicContent.service.js` so `productId`/`categorySlug` resolve against the exact published-only / preview visibility rules (`422` for unknown or unpublished targets).
  - Fixed a Mongoose 9 import-time initialization bug uncovered by tests (`bufferCommands: false` caused premature `Model.init()` while disconnected to cache a rejected `$init` promise with `Cannot read properties of undefined (reading 'createCollection')`): set `autoCreate: false, autoIndex: false` on `enquirySchema` and replaced `Model.init()` in `enquiry.repository.js` with `WeakMap`-cached `Model.createIndexes()` keyed per live `db` handle.
  - Atomic single-document insert of `Enquiry` + embedded `mailJob` (`state: "pending"`), sequential idempotent replay (`200`, `meta.replayed: true`), conflict rejection (`409 IDEMPOTENCY_CONFLICT`), and `503 SERVICE_UNAVAILABLE` on DB outage. Receipts return `id`, `referenceId`, `source`, `status: "received"`, `createdAt` without claiming email delivery completed.
- **Mail templates, header-injection guard, transports & retry worker (`src/modules/mail/`, `src/jobs/sendEnquiries.js`):**
  - `mailTemplates.js`: `escapeHtml` applied to all dynamic HTML email content; `assertSafeHeaderValue` / `assertSafeAddressHeader` block CR/LF/NUL/control/multi-address header injection; fixed server-side `from`/`to` and validated visitor `replyTo`.
  - `mailTransport.js`: local in-memory `capture` transport (used in tests/dev); `createSmtpTransport` using `nodemailer` with hard guard throwing when `NODE_ENV === "test"`.
  - `redactMailError.js`: strips configured secrets, URI credentials, email addresses, and control characters, truncating to `240` chars.
  - `sendEnquiries.js`: lease-based retry worker (`claimNextDueMailJob` atomic `findOneAndUpdate`, `expireExhaustedLeases`, exponential backoff capped at `300s`, permanent failure transition + redacted alert callback, serialized overlapping triggers, and graceful `stop()` wired into `server.js` shutdown before DB disconnect).
- **Private operator inspection (no CMS):**
  - `enquiry.operator.js` and `backend/scripts/inspect-failed-enquiries.js` (`npm run enquiries:failed`, `--include-retrying`, `--limit`, `--requeue <id>`), returning redacted job metadata (`senderHint` masked email, no `message`/`name`/`phone`/`subject`/`email`).
- **Docs & tests:**
  - Added `backend/tests/unit/mail-security.test.js` and `backend/tests/integration/enquiries-and-delivery.test.js`.
  - Updated `docs/API-Examples.md` and `README.md`. Saved Gravitas evidence under `artifacts/phase-13/gravitas/evidence.json`. `frontend/` remained untouched.

### Files Created / Modified

- Modified: `backend/package.json`, `backend/package-lock.json`, `backend/.env.example`, `backend/.env` (gitignored)
- Modified: `backend/src/config/env.js`, `backend/src/modules/content/publicContent.service.js`, `backend/src/modules/enquiries/enquiry.model.js`, `backend/src/modules/enquiries/enquiry.repository.js`, `backend/src/app.js`, `backend/src/server.js`
- Created: `backend/src/middleware/rateLimit.js`
- Created: `backend/src/modules/enquiries/enquiry.validation.js`, `backend/src/modules/enquiries/enquiry.service.js`, `backend/src/modules/enquiries/enquiry.routes.js`, `backend/src/modules/enquiries/enquiry.operator.js`
- Created: `backend/src/modules/mail/mailTemplates.js`, `backend/src/modules/mail/mailTransport.js`, `backend/src/modules/mail/redactMailError.js`
- Created: `backend/src/jobs/sendEnquiries.js`
- Created: `backend/scripts/inspect-failed-enquiries.js`
- Created: `backend/tests/unit/mail-security.test.js`, `backend/tests/integration/enquiries-and-delivery.test.js`
- Modified: `docs/API-Examples.md`, `README.md`, `PROGRESS.md`
- Created (gitignored): `artifacts/phase-13/gravitas/{policy-decision.json,contract.json,evidence.json}`

### Exact Windows PowerShell Commands & Verified Outcomes

1. **Install `nodemailer`**
   ```powershell
   Set-Location "d:\all c\Desktop\brixtonpower\backend"; npm install nodemailer
   ```
   Outcome: exit `0` — added `1` package, `0` vulnerabilities.

2. **Backend lint, full test suite, and approved content validation**
   ```powershell
   Set-Location "d:\all c\Desktop\brixtonpower\backend"; npm run lint; if ($LASTEXITCODE -eq 0) { npm test }; if ($LASTEXITCODE -eq 0) { npm run validate:content }
   ```
   Outcome: exit `0`:
   - `Syntax and zero-comment checks passed on 36 JS files.`
   - `tests 34 / suites 7 / pass 34 / fail 0 / cancelled 0 / skipped 0 / duration_ms 17303.0904`:
     - `enquiries-and-delivery.test.js` (`5/5`): product/contact/category `201` + capture delivery with HTML escaping, bad email/header injection/arbitrary recipient/honeypot/unknown & draft product/unknown category/cross-origin `403`/missing prod origin `403`/`415`/`413`, sequential replay + `409` conflict + `8` simultaneous duplicates yielding `1` `201` + `7` `200` and `1` DB record, throttling `429` + `Retry-After`, DB down `503`, provider failure durable pending job + redacted errors + backoff skip + permanent failure alert + redacted operator inspection + requeue + expired lease reclamation.
     - `mail-security.test.js` (`4/4`): HTML escaping, header injection blocking, error secret/email redaction, SMTP blocked when `NODE_ENV=test`.
     - `persistence-and-lifecycle.test.js` (`5/5`), `public-content-api.test.js` (`5/5`), `env.test.js` (`6/6`), `health.test.js` (`4/4`), `importer.test.js` (`5/5`).
   - `validate:content`: `valid: true` (`approved/catalogue.json`).
   (First backend test run failed 6/34 due to premature Mongoose `Model.init()` caching a rejected `$init` when `bufferCommands: false`; fixed via `autoCreate: false, autoIndex: false` + `WeakMap`-cached `Model.createIndexes()` per live DB handle.)

3. **Build kit & frontend regression checks**
   ```powershell
   node "D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\verify.mjs"; if ($LASTEXITCODE -eq 0) { Set-Location "d:\all c\Desktop\brixtonpower\frontend"; npm test }; if ($LASTEXITCODE -eq 0) { npm run lint }; if ($LASTEXITCODE -eq 0) { npm run build }
   ```
   Outcome: exit `0` — `Kit verified. 50 cards, 44 detail texts, 24 image matches, 8 categories, 3 slides, 56 screenshots, 150 assets, 18 prompts.`; frontend `9/9` tests passed; ESLint `0` errors/warnings; Next.js `16.5.3` Turbopack build succeeded in `35.9s` (same pre-existing dynamic `fs.readFileSync(options.fixturePath)` warning in `fixture-adapter.js`).

### Outstanding Decisions (from `docs/Decisions.md`)

- Owner-controlled destination mailbox (`ENQUIRY_TO`), verified sender address/domain (`MAIL_FROM`), SMTP host/credentials, and DNS (SPF/DKIM/DMARC) for production delivery.
- Enquiry retention policy and operator alert destination (e.g. webhook/log monitoring) for permanently failed mail jobs.
- Whether `phone` on `/contactus/` remains optional or becomes required, and whether in-memory single-instance rate limiting is sufficient vs Redis/shared store for multi-instance deployment.
- All earlier open decisions from Phases 01–12 remain open (`67` unresolved records before promoting into `approved/catalogue.json`, CMS vs versioned JSON, MongoDB hosting/backups, `teamApproved`, redirects, media replacements, verified blog dates, font licensing, social/WhatsApp, homepage header mode, marketing claims, mobile acceptance criteria).

### Next Step

- Phase 14 (`D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\prompts\14-integration.md`). Stop after Phase 13.

---

## Phase 14 | Switch frontend to Express

- **Status:** Completed
- **Date:** 2026-12-28

### Scope Completed

- **Proxy & environment configuration (`frontend/next.config.mjs`, `.env.example`, `.env.local`):**
  - Switched `CONTENT_SOURCE` default and local config to `api` with `API_INTERNAL_URL=http://localhost:5000/api/v1` and `API_TIMEOUT_MS=5000`.
  - Added `async rewrites()` proxying `/api/v1/enquiries/` and `/api/v1/enquiries` to `${apiInternalUrl}/enquiries` without `308` redirects under `trailingSlash: true`.
- **Server-side API content adapter & selector (`frontend/src/lib/content/`):**
  - Extracted shared `constants.js` (`ALLOWED_PRODUCT_PREFIXES`, `ALLOWED_ARTICLE_SLUGS`, pagination/timeout bounds).
  - Implemented `api-adapter.js` with `ContentApiError`, URL/timeout validation (`100..30000ms`, default `5000ms`), `AbortController` timeouts (`504 API_TIMEOUT`), `cache: "no-store"`, `404` -> `null` on lookup endpoints, `"data"` envelope validation, and `503 API_UNAVAILABLE` on network/5xx errors without fixture fallback.
  - Updated `index.js` to default to `apiAdapter`, reject browser execution and `CONTENT_SOURCE=fixture` in production, and guard `import("./fixture-adapter.js")` behind `process.env.NODE_ENV !== "production"` so Turbopack excludes fixture/draft JSON from production builds (also eliminating the pre-existing dynamic `fs` build warning).
- **Connected enquiry forms & idempotency (`frontend/src/lib/api/enquiries-client.js`, `ProductEnquiryForm.js`, `ContactEnquiryForm.js`):**
  - Implemented `buildSubmissionIntentSignature`, `generateIdempotencyKey`, `resolveSubmissionIntent` (reusing key for identical trimmed intent, rotating on change), and `submitEnquiryRequest` (`POST /api/v1/enquiries/`, `10s` timeout, safe JSON parsing for non-JSON proxy errors, `422` field error mapping, `429`, `409` `resetIntent`, `403`, `404`, `5xx`).
  - Removed preview-only banners from both forms, added hidden `website` honeypot inputs, double-click prevention via `submittingRef` + disabled `"Sending..."` button, retained all field values on error, and rendered `enquiry-receipt` / `contact-enquiry-receipt` with `referenceId` only after persistence (truthfully stating recorded and queued for notification).
- **Explicit error, 404, empty & loading states + async `(site)` routes:**
  - Added static `frontend/src/app/not-found.js` (zero API calls so `/_not-found` prerenders offline), `(site)/not-found.js`, `app/error.js` (`data-testid="api-error-state"`, retry `reset()`, zero stack traces), and `(site)/error.js`.
  - Moved `RouteLoadingSkeleton.js` onto non-404 routes (`aboutus/loading.js`, `blogs/loading.js`, `contactus/loading.js`) and removed `(site)/loading.js` so Next.js 16 does not flush streaming `HTTP 200` headers before dynamic routes call `notFound()`. Updated `[articleSlug]/page.js` `generateMetadata` to invoke `notFound()` for disallowed/missing slugs.
  - Converted all 11 `(site)` layout/page Server Components to `async`/`await`, with neutral `EMPTY_DEPLOYMENT_SETTINGS` when `/settings` returns `404` on unseeded deployments and explicit empty states (`catalogue-empty-state`, `page-empty-state`, `blogs-empty-state`).
- **Tests, documentation & evidence:**
  - Added `frontend/tests/api-adapter.test.js` (`6/6`) while keeping `frontend/tests/content-adapter.test.js` (`9/9`) untouched.
  - Added end-to-end Chrome CDP + isolated MongoDB `7.0.16` smoke harness `artifacts/phase-14/verify-phase14.mjs` (using gitignored `seeded-approved-test-catalogue.json` copy with `datasetStage: "approved"` and cleared blocking flags; committed `backend/data/approved/catalogue.json` remains empty pending owner sign-off).
  - Updated `README.md` with Phase 14 API config and build-time `rewrites()` notes. Saved Gravitas records under `artifacts/phase-14/gravitas/`.

### Files Created / Modified

- Modified: `frontend/next.config.mjs`, `frontend/.env.example`, `frontend/.env.local` (gitignored)
- Created: `frontend/src/lib/content/constants.js`, `frontend/src/lib/content/api-adapter.js`, `frontend/src/lib/api/enquiries-client.js`, `frontend/src/components/layout/RouteLoadingSkeleton.js`
- Modified: `frontend/src/lib/content/index.js`, `frontend/src/components/catalogue/ProductEnquiryForm.js`, `frontend/src/components/forms/ContactEnquiryForm.js`
- Created: `frontend/src/app/not-found.js`, `frontend/src/app/(site)/not-found.js`, `frontend/src/app/error.js`, `frontend/src/app/(site)/error.js`, `frontend/src/app/(site)/aboutus/loading.js`, `frontend/src/app/(site)/blogs/loading.js`, `frontend/src/app/(site)/contactus/loading.js`
- Modified: `frontend/src/app/(site)/layout.js`, `frontend/src/app/(site)/page.js`, `frontend/src/app/(site)/products/page.js`, `frontend/src/app/(site)/product-category/[slug]/page.js`, `frontend/src/app/(site)/product-category/[slug]/page/[number]/page.js`, `frontend/src/app/(site)/service/[slug]/page.js`, `frontend/src/app/(site)/products/[slug]/page.js`, `frontend/src/app/(site)/aboutus/page.js`, `frontend/src/app/(site)/blogs/page.js`, `frontend/src/app/(site)/[articleSlug]/page.js`, `frontend/src/app/(site)/contactus/page.js`
- Created: `frontend/tests/api-adapter.test.js`
- Modified: `README.md`, `PROGRESS.md`
- Created (gitignored): `artifacts/phase-14/verify-phase14.mjs`, `artifacts/phase-14/seeded-approved-test-catalogue.json`, `artifacts/phase-14/verification-report.json`, `artifacts/phase-14/*.png` (9 screenshots), `artifacts/phase-14/gravitas/{policy-decision.json,contract.json,evidence.json}`

### Exact Windows PowerShell Commands & Verified Outcomes

1. **Frontend unit tests, ESLint, production build, and draft bundle isolation**
   ```powershell
   Set-Location frontend; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run lint; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Set-Location ..; $hits = Get-ChildItem -Path "frontend/.next/server" -Recurse -File | Select-String -Pattern "Square Nuts|catalogue-fixture\.json|grid-001" -SimpleMatch:$false; if ($hits) { exit 1 } else { Write-Output "BUILD_BUNDLE_CLEAN: 0 fixture/draft references in frontend/.next/server" }
   ```
   Outcome: exit `0` — `15/15` tests passed (`api-adapter.test.js` `6/6`, untouched `content-adapter.test.js` `9/9`); ESLint `0` errors / `0` warnings; Next.js `16.5.3` Turbopack build succeeded in `36.1s` with `0` warnings (`/_not-found` static, all 10 site routes dynamic); `BUILD_BUNDLE_CLEAN: 0 fixture/draft references in frontend/.next/server`.

2. **End-to-end Chrome CDP + MongoDB `7.0.16` + `next start` smoke test**
   ```powershell
   node artifacts/phase-14/verify-phase14.mjs
   ```
   Outcome: exit `0` — `PHASE14_VERIFY_OK`:
   - `unseeded`: `productsEmptyStateVisible: true`, `productCards: 0`, true HTTP `404` on `/service/square-nuts/`, `/products/brass-reducers/`, and `/innovations-in-brass-manufacturing-from-foundry-to-global-markets/`. (First run caught `(site)/loading.js` streaming HTTP `200` on `/service/square-nuts/` — resolved by scoping `loading.js` to non-404 routes and calling `notFound()` in `[articleSlug]/page.js` `generateMetadata`. Second run caught missing `datasetStage: "approved"` / blocking `approvalFlags` in the test-seed helper — resolved in `verify-phase14.mjs`.)
   - `catalogueAndProductEnquiry`: `50` -> `12` (`Fasteners Nuts`) -> `Square Nuts`; invalid email retained message and wrote `0` DB records; valid submit displayed receipt `enq_d24b1cf12a32482e9ff5ffd51c1ea2b2`, persisted `1` MongoDB record (`productId: "grid-001"`, `productNameSnapshot: "Square Nuts"`, `deliveryStatus: "sent"`), captured `1` email (`replyTo: "buyer@example.test"`), and Browser Back restored `/products/?category=fasteners-nuts` (`12` cards, `aria-current="page"`).
   - `directContactEnquiry`: invalid email retained all 5 fields and wrote `0` DB records; valid submit displayed receipt `enq_2b4657c8cedf4de1afd51572cd3dd26c`, persisted `2` total MongoDB records (`phone: "+91 98989 67165"`), and captured `2` total emails.
   - `mobileUi`: zero horizontal overflow at `390x844` and `360x800` across `/`, `/products/?category=fasteners-nuts`, `/service/square-nuts/`, and `/contactus/`; detail sidebar stacked below main content.
   - `offlineApi`: Express stopped while `next start` remained running; `/contactus/` submission rendered `contact-error-banner` retaining all 5 fields with `0` receipts; `/products/` rendered `api-error-state` with `0` product cards (no fixture fallback).
   - `pageErrors: []`; `consoleErrors` contained only React's expected production error-boundary log (`Minified React error #441`) triggered during the intentional offline `/products/` outage check.
   - Screenshots saved under `artifacts/phase-14/` (`desktop-products.png`, `desktop-filtered.png`, `desktop-product-enquiry-receipt.png`, `desktop-contact-receipt.png`, `mobile-products.png`, `mobile-detail.png`, `mobile-contact.png`, `desktop-contact-offline-error.png`, `desktop-products-offline-error.png`) and visually verified (`desktop-product-enquiry-receipt.png`, `mobile-detail.png`, `desktop-products-offline-error.png`).

3. **Build kit, backend regression & zero-comment checks**
   ```powershell
   node "D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\verify.mjs"; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Set-Location backend; npm run lint; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run validate:content
   ```
   Outcome: exit `0` — `Kit verified. 50 cards, 44 detail texts, 24 image matches, 8 categories, 3 slides, 56 screenshots, 150 assets, 18 prompts.`; backend lint passed (`36` JS files); backend tests `34/34` passed (`7` suites); `validate:content` returned `valid: true` (`approved/catalogue.json`, `0` records). Zero-comment check across `61` frontend/config/smoke `.js`/`.mjs` files passed with `0` hits.

### Outstanding Decisions (from `docs/Decisions.md`)

- Owner sign-off for the `67` unresolved records before promoting into `backend/data/approved/catalogue.json` (still intentionally empty in version control so unapproved drafts stay off public deployments).
- Confirm whether optional CMS/admin phases (Phases 15–16) are needed or whether catalogue management stays developer-managed versioned JSON (proceeding directly to Phase 17 QA).
- Note on `/products/` route-transition loading skeleton: omitted intentionally because Next.js App Router applies `products/loading.js` to `/products/[slug]` as well, which would mask true HTTP `404` status codes on missing `/products/[slug]` pages (can revisit with a route group if UX testing requests a `/products/` skeleton).
- All earlier open decisions from Phases 01–13 remain open (MongoDB hosting/backups, `teamApproved`, redirects, media replacements, verified blog dates, font license, social/WhatsApp URLs, homepage header mode, marketing claims, production SMTP/mailbox/DNS, retention/alerting, optional vs required `phone`, single-instance vs shared rate limiter, mobile acceptance criteria).

### Next Step

- Phase 15/16 (optional CMS if approved) or Phase 17 (`D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\prompts\17-qa.md`). Stop after Phase 14.

---

## Phase 15 | Optional CMS access

- **Status:** Completed
- **Date:** 2026-12-28

### Approved Scope Decision

- Owner confirmed staff CMS editing is approved (`Implement Phase 15 now`), activating the optional admin access phase (Phase 16 will migrate editable published content to MongoDB as the single editable source of truth per `docs/Architecture.md`).

### Scope Completed

- **Environment & session config (`backend/src/config/env.js`, `backend/.env.example`):**
  - Added `SESSION_SECRET` (required in production, `>= 32` chars, rejects weak/placeholder values in production, lazy ephemeral random secret only in dev/test), `ADMIN_COOKIE_SECURE` (default `true`, cannot be disabled in production), `ADMIN_SESSION_TTL_MS` (`28800000`, 8h), `ADMIN_SESSION_IDLE_TTL_MS` (`3600000`, 1h), `ADMIN_LOGIN_RATE_LIMIT_WINDOW_MS` (`900000`, 15m), and `ADMIN_LOGIN_RATE_LIMIT_MAX` (`5`).
- **Auth primitives using Node `crypto` only (zero new packages):**
  - `backend/src/modules/auth/roles.js`: least-privilege RBAC (`admin`, `editor`, `enquiry_reviewer`) across 7 permissions.
  - `backend/src/modules/auth/password.js`: async `scrypt` (`N=16384, r=8, p=1, keylen=64`), bounded hash parsing, `timingSafeEqual`, dummy scrypt verification for unknown/inactive accounts, and strong password policy (`12..128` chars, complexity, weak-term & email-prefix checks).
  - `backend/src/modules/auth/cookies.js`: `brixton_admin_session` (`HttpOnly; Secure; SameSite=Strict; Path=/`) and prototype-pollution-safe `parseCookies`.
  - `backend/src/modules/auth/csrf.js`: HMAC-SHA256 CSRF derivation/verification tied to `sessionId:csrfNonce`, mandatory same-origin `Origin`/`Referer` enforcement, and `X-CSRF-Intent: admin-login` header check.
- **Persistence, service, guard, routes & private provisioning CLI:**
  - `adminUser.model.js` (`admin_users`) and separate `adminSession.model.js` (`admin_sessions` with TTL expiry on `expiresAt`), both with `bufferCommands: false, autoCreate: false, autoIndex: false`.
  - `auth.repository.js` storing SHA-256 `tokenHash` (never raw cookie tokens) with `WeakMap`-cached per-DB `createIndexes()`.
  - `auth.validation.js`, `auth.service.js` (per-email failed-login throttle, idle + absolute expiry enforcement, active-account check, DB outage `503`), `backend/src/middleware/requireAdmin.js` (`adminNoCacheHeaders` setting `Cache-Control: no-store` + `X-Robots-Tag: noindex, nofollow, noarchive`, `requireAuth`, `requireCsrf`, `requirePermission`).
  - `auth.routes.js` mounted in `backend/src/app.js` with `16kb` `/api/v1/admin` body limit: `POST/GET/DELETE /api/v1/admin/session`, `GET /api/v1/admin/access`, `GET /api/v1/admin/users` (`users:manage`), `POST /api/v1/admin/sessions/revoke-all`, and catch-all `/admin` `requireAuth` guard. Zero public registration routes.
  - `auth.provision.js` and `backend/scripts/provision-admin.js` (`npm run admin:provision`): requires password via `ADMIN_BOOTSTRAP_PASSWORD` (deleted immediately after read) or `--password-stdin`, rejects `--password`/`-p` CLI flags, enforces no default password and single-bootstrap guard unless `--allow-additional`, and supports `--deactivate <email>` with immediate session revocation.
- **Separate `/admin` frontend & same-origin proxy:**
  - Updated `frontend/next.config.mjs` `rewrites()` to proxy `/api/v1/admin/{session,access,users,sessions/revoke-all}` (with and without trailing slash).
  - Created `frontend/src/lib/seo/constants.js` (`DISALLOWED_CRAWLER_PREFIXES`, `isPublicIndexablePath`), `frontend/src/lib/api/admin-server.js`, and `frontend/src/lib/api/admin-client.js`.
  - Created sibling `/admin` routes/components excluded from public `SiteShell`, navigation, and indexing (`robots: noindex, nofollow, nocache`): `app/admin/layout.js`, `app/admin/error.js`, `app/admin/login/page.js`, `app/admin/page.js`, `AdminLoginForm.js`, `AdminWorkspaceClient.js`.
- **Tests, docs & evidence:**
  - Added `backend/tests/unit/auth-security.test.js` (`5/5`), `backend/tests/integration/admin-auth.test.js` (`3/3`), extended `backend/tests/unit/env.test.js` (`7/7`), and added `frontend/tests/admin-client.test.js` (`2/2`).
  - Updated `docs/API-Examples.md` and `README.md` with redacted examples and private provisioning commands.
  - Saved `artifacts/phase-15/verify-phase15.mjs`, `verification-report.json`, 4 screenshots, and `gravitas/` records.

### Files Created / Modified

- Modified: `backend/package.json`, `backend/.env.example`, `backend/src/config/env.js`, `backend/src/app.js`, `backend/tests/unit/env.test.js`
- Created: `backend/src/modules/auth/{roles,password,cookies,csrf,adminUser.model,adminSession.model,auth.repository,auth.validation,auth.service,auth.routes,auth.provision}.js`, `backend/src/middleware/requireAdmin.js`, `backend/scripts/provision-admin.js`, `backend/tests/unit/auth-security.test.js`, `backend/tests/integration/admin-auth.test.js`
- Modified: `frontend/next.config.mjs`
- Created: `frontend/src/lib/seo/constants.js`, `frontend/src/lib/api/{admin-server,admin-client}.js`, `frontend/src/components/admin/{AdminLoginForm,AdminWorkspaceClient}.js`, `frontend/src/app/admin/{layout,error,page}.js`, `frontend/src/app/admin/login/page.js`, `frontend/tests/admin-client.test.js`
- Modified: `docs/API-Examples.md`, `README.md`, `PROGRESS.md`
- Created (gitignored): `artifacts/phase-15/{verify-phase15.mjs,verification-report.json}`, `artifacts/phase-15/*.png` (4 screenshots), `artifacts/phase-15/gravitas/{policy-decision.json,contract.json,evidence.json}`

### Exact Windows PowerShell Commands & Verified Outcomes

1. **Backend lint, full test suite, and approved content check**
   ```powershell
   Set-Location backend; npm run lint; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run validate:content
   ```
   Outcome: exit `0` — `Syntax and zero-comment checks passed on 51 JS files.`; `tests 43 / suites 9 / pass 43 / fail 0` (`auth-security` `5/5`, `admin-auth` `3/3`, `env` `7/7`, plus all 34 prior backend tests); `validate:content` `valid: true` (`approved/catalogue.json`, `0` records). (First run failed 1 assertion in `auth-security.test.js` because `"aaaaaaaaaaaa1"` contains 2 distinct characters; updated to `"aaaaaaaaaaaa"` and re-ran cleanly.)

2. **Frontend tests, ESLint, production build, and bundle isolation**
   ```powershell
   Set-Location frontend; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run lint; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Set-Location ..; $hits = Get-ChildItem -Path "frontend/.next/server" -Recurse -File | Select-String -Pattern "Square Nuts|catalogue-fixture\.json|grid-001" -SimpleMatch:$false; if ($hits) { exit 1 } else { Write-Output "BUILD_BUNDLE_CLEAN: 0 fixture/draft references in frontend/.next/server" }
   ```
   Outcome: exit `0` — `tests 17 / suites 4 / pass 17 / fail 0` (`admin-client` `2/2`, untouched `api-adapter` `6/6`, untouched `content-adapter` `9/9`); ESLint `0` errors / `0` warnings; Next.js `16.5.3` Turbopack build succeeded in `25.6s` with `0` warnings (`ƒ /admin`, `ƒ /admin/login`, `/_not-found` static); `BUILD_BUNDLE_CLEAN: 0 fixture/draft references in frontend/.next/server`.

3. **End-to-end Chrome CDP + MongoDB `7.0.16` + `next start` smoke test**
   ```powershell
   node artifacts/phase-15/verify-phase15.mjs
   ```
   Outcome: exit `0` — `PHASE15_VERIFY_OK`:
   - `publicIsolation`: `0` `/admin` links across `/`, `/products/`, `/contactus/`.
   - `unauthenticatedAndBadLogin`: `307` -> `/admin/login/`, `robotsMeta: "noindex, nofollow, nocache"`, separate `admin-shell`, `emailRetained: true`, `cookieAbsentOnFailure: true`.
   - `adminLoginCsrfLogout`: `cookieFlags: { httpOnly: true, secure: true, sameSite: "Strict" }`, `documentCookieEmpty: true`, `rosterRows: 2`, CSRF `DELETE` without `X-CSRF-Token` rejected (`403`), logout cleared cookie and `/admin/` redirected again.
   - `mobileUi`: zero horizontal overflow at `390x844` and `360x800` on `/admin/` and `/admin/login/`.
   - `editorRbac`: `role: "editor"`, `staffRosterHidden: true`, in-page `GET /api/v1/admin/users/` returned `403`.
   - `consoleErrors: []`, `pageErrors: []`, zero leaked secrets/tokens in `verification-report.json`.
   - Visually inspected `desktop-admin-login.png`, `desktop-admin-workspace.png`, and `mobile-admin-workspace.png`.

4. **Build kit & frontend zero-comment checks**
   ```powershell
   node "D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\verify.mjs"; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node -e "..."
   ```
   Outcome: exit `0` — `Kit verified. 50 cards, 44 detail texts, 24 image matches, 8 categories, 3 slides, 56 screenshots, 150 assets, 18 prompts.`; `ZERO_COMMENT_CHECKED 71 FILES HITS 0`.

### Outstanding Decisions (from `docs/Decisions.md`)

- **CMS migration in Phase 16:** Because staff editing is approved, Phase 16 should establish MongoDB as the single editable source of truth for categories, products, posts, pages, settings, media uploads, and enquiry workflow management (replacing the developer-managed JSON store as the editable layer, per `docs/Architecture.md`).
- Confirm production `SESSION_SECRET` delivery via host secret manager, HTTPS termination for `Secure` cookies, optional MFA / SSO policy if desired later, and multi-instance shared rate-limit store (Redis) vs single-instance in-memory login throttling.
- Confirm initial staff email addresses/roles to provision privately via `npm run admin:provision` in staging/production (never committed).
- All unresolved content, media, legal, SMTP/mailbox/DNS, redirect, and mobile acceptance decisions from Phases 01–14 remain open before launch.

### Next Step

- Phase 16 | Optional CMS editing (`D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\prompts\16-admin-content.md`). Stop after Phase 15.

---

## Phase 16 | Optional CMS editing

- **Status:** Completed
- **Date:** 2026-12-29

### Decisions Applied (User-Confirmed via `/grill-me`)

- **Single editable source of truth:** MongoDB (`CONTENT_STORE_MODE=mongo` default) for categories, products, posts, pages, settings, media metadata, redirects, revisions, and enquiries; idempotent `npm run cms:seed` imports JSON without overwriting staff edits. Legacy file store preserved only when `CONTENT_STORE_MODE=file` (or explicit store/file options in tests).
- **Isolated media uploads:** Raw raster bytes only (WebP, PNG, JPEG; no SVG/XML/HTML), max `5 MB`, `32..6000 px`, `<= 25M` pixels, stored outside `frontend/public/media/` (`MEDIA_UPLOAD_DIR`, default `backend/storage/media/uploads`) and served at `GET /media/uploads/:fileName` with `X-Content-Type-Options: nosniff` and `Content-Security-Policy: default-src 'none'`. `frontend/public/media/` remains at exact `49` curated files.
- **Redirects & dynamic post slugs:** Slugs locked by default; confirmed rename of published records writes chain-collapsed `308` rules in `cms_redirects`, resolved via `GET /api/v1/redirects/resolve` + `permanentRedirect()` on dynamic public routes. Dynamic non-reserved CMS post slugs supported.
- **Draft previews, deletion protection & RBAC:** Session-protected `/admin/preview/{category,product,post}/[id]/` and `/admin/preview/page/[key]/` routes (`no-store`, `noindex, nofollow`). Category delete blocked with `409 CATEGORY_IN_USE`; media delete blocked with `409 MEDIA_IN_USE`. `DELETE` product/post auto-archives if previously published or linked; unlinked drafts hard-delete. `admin` + `editor` manage catalogue/pages/media; `admin` only for settings; `admin` + `enquiry_reviewer` for enquiries. Posts require verified `publishedAt` ISO date before publishing. `/admin` and `/api` blocked in public navigation (`422`).

### Scope Completed

- **Backend persistence, validation, media, seed & routes:**
  - Updated `backend/.gitignore` (`storage/`), `backend/.env.example`, `backend/src/config/env.js` (`CONTENT_STORE_MODE`, `MEDIA_UPLOAD_DIR`, `MEDIA_UPLOAD_MAX_BYTES`), `backend/package.json` (`cms:seed`), `backend/src/modules/enquiries/enquiry.model.js` (`version`), `backend/src/modules/auth/auth.service.js`, `backend/src/modules/content/{publicContent.service,publicContent.routes}.js`, `backend/src/modules/enquiries/enquiry.service.js`, `backend/src/jobs/sendEnquiries.js`, `backend/src/app.js`, and `backend/src/server.js`.
  - Created `backend/src/modules/media/{imageInspector,media.service}.js`.
  - Created `backend/src/modules/cms/models/{category,product,post,page,siteSettings,mediaAsset,redirectRule,contentRevision}.model.js`, `backend/src/modules/cms/{cms.repository,mongoCatalogueStore,cms.seed,cms.validation,cms.service,cms.routes}.js`, and `backend/scripts/seed-cms.js`.
- **Frontend proxy, `CmsImage`, redirects, admin managers & draft previews:**
  - Updated `frontend/next.config.mjs` (rewrites for `/media/uploads/:fileName{/}`, `/api/v1/enquiries{/}`, `/api/v1/admin/session{/}`, `/api/v1/admin/:path*{/}`).
  - Created `frontend/src/components/ui/CmsImage.js` (`unoptimized` for `/media/uploads/*`) and switched all 14 `next/image` imports to `@/components/ui/CmsImage`.
  - Updated `frontend/src/lib/content/{constants,api-adapter,index}.js` and dynamic routes `(site)/{[articleSlug],service/[slug],products/[slug],product-category/[slug]}/page.js` to resolve `308` redirects before `notFound()`.
  - Updated `frontend/src/lib/api/{admin-server,admin-client}.js` and `frontend/src/components/admin/AdminWorkspaceClient.js`.
  - Created `frontend/src/components/admin/{AdminSubNav,AdminForbiddenNotice,ConfirmActionDialog,MediaPickerField,CategoriesManager,ProductsManager,PostsManager,PagesManager,SettingsManager,MediaManager,EnquiriesManager,HistoryViewer}.js`, `frontend/src/app/admin/{categories,products,posts,pages,settings,media,enquiries,history}/page.js`, and `frontend/src/app/admin/preview/{category/[id],product/[id],post/[id],page/[key]}/page.js`.
- **Partial CMS page render safety fix (caught by Chrome CDP smoke test):**
  - Hardened `frontend/src/components/home/{HeroCarousel,CompanyOverviewSection,BenefitsSection}.js` and `frontend/src/app/(site)/aboutus/page.js` to guard optional images/sub-sections and fall back `slide.title || slide.heading`, `slide.primaryHref || slide.ctaHref || "/products/"`, and `slide.secondaryHref || "/contactus/"`. Aligned `frontend/src/components/admin/PagesManager.js` defaults with `title`/`heading`, `primaryHref`/`secondaryHref`, and `companyOverview.images: null`.
- **Tests, docs & evidence:**
  - Created `backend/tests/unit/image-inspector.test.js` (`3/3`) and `backend/tests/integration/cms-editing.test.js` (`4/4`).
  - Updated `docs/API-Examples.md` and `README.md`.
  - Created `artifacts/phase-16/verify-phase16.mjs`, `verification-report.json`, 11 screenshots under `artifacts/phase-16/screenshots/`, and `gravitas/{policy-decision,contract,evidence}.json`.

### Exact Windows PowerShell Commands & Verified Outcomes

1. **Backend lint, full test suite, and approved content validation**
   ```powershell
   Set-Location backend; npm run lint; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run validate:content
   ```
   Outcome: exit `0` — `Syntax and zero-comment checks passed on 70 JS files.`; `tests 50 / suites 11 / pass 50 / fail 0` (`imageInspector` `3/3`, `cms-editing` `4/4`, plus all `43` prior tests); `validate:content` `valid: true` (`approved/catalogue.json`, `0` records).
   *(Initial test runs fixed 3 test-payload mismatches: removed non-exported `enquiryRepository.ensureIndexes()`, added `X-CSRF-Intent: admin-login` in `loginAs`, captured post-reorder/post-cascade `version` values, used `media.src` instead of `media.url`, sent `productId` for product enquiry, and added `subject` for contact enquiry.)*

2. **Frontend tests, ESLint, production build, and bundle isolation**
   ```powershell
   Set-Location frontend; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run lint; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run build
   $hits = Get-ChildItem -Path "frontend\.next\server" -Recurse -File -Include "*.js","*.json","*.html" | Select-String -Pattern "Square Nuts|catalogue-fixture\.json|grid-001" -List; if ($hits) { exit 1 } else { Write-Output "BUNDLE_ISOLATION_OK: 0 matches" }
   ```
   Outcome: exit `0` — `tests 17 / suites 4 / pass 17 / fail 0`; ESLint `0` errors / `0` warnings; Next.js `16.5.3` Turbopack build succeeded (`Compiled successfully in 819ms` on rebuild after partial-page safety fixes, all `24` routes including `8` admin modules and `4` preview routes); `BUNDLE_ISOLATION_OK: 0 matches`.

3. **End-to-end Chrome CDP + MongoDB `7.0.16` + `next start` verification**
   ```powershell
   node "artifacts/phase-16/verify-phase16.mjs"
   ```
   Outcome: exit `0` — `PHASE16_VERIFY_OK`:
   - `media`: uploaded 2 real PNGs through Next.js `rewrites()` binary proxy (`complete && naturalWidth > 0`).
   - `categories`: draft hidden publicly, preview banner rendered, published visible on `/products/`, empty temp category deleted via confirmation dialog.
   - `products`: draft `404`, preview rendered, `CATEGORY_IN_USE` blocked deleting referenced category (`409`), published visible with image #1, image replaced with #2 and public page updated, media delete blocked for #2 (`409`) and succeeded for #1 (`200`), confirmed slug rename emitted HTTP `308` (`/service/precision-test-valve/` -> `/service/precision-control-valve/`), archived product returned `404`.
   - `posts`: draft `404`, preview rendered, published with verified date `2026-12-28`, visible on `/blogs/` and `/brass-cnc-machining-guide/`.
   - `pages`: updated & published Home hero heading and About Us intro heading, preview banner rendered, reflected on `/` and `/aboutus/`.
   - `settings`: updated & published phone/address/footer strip heading, reflected on `/contactus/`, `0` `/admin` links on public pages.
   - `enquiries`: submitted real contact enquiry on `/contactus/`, updated status `received -> in_review -> responded`, persisted on reload.
   - `history`: `20` append-only revision rows rendered.
   - `rbac`: `editor` forbidden on `/admin/settings/` & `/admin/enquiries/` (`403`); `enquiry_reviewer` allowed on `/admin/enquiries/` and forbidden on `/admin/products/` (`403`).
   - `mobile`: zero horizontal overflow at `390x844` and `360x800` on `/admin/enquiries/` and `/service/precision-control-valve/`.
   - `consoleErrors: []`, `pageErrors: []`, zero leaked secrets/passwords/tokens in `verification-report.json`.
   - Visually inspected screenshots (`desktop-admin-media.png`, `desktop-admin-categories.png`, `desktop-preview-product.png`, `desktop-public-product.png`, `desktop-admin-products.png`, `desktop-admin-posts.png`, `desktop-admin-settings.png`, `desktop-admin-enquiries.png`, `desktop-admin-history.png`, `mobile-admin-enquiries-390.png`).
   *(Earlier runs caught a real crash on `/admin/preview/page/home/` for imageless/partial slides, fixed above, and a test selector mismatch `admin-login-form` -> `admin-login-submit`.)*

4. **Build kit & frontend/artifact zero-comment audit**
   ```powershell
   node "D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\verify.mjs"
   ```
   Outcome: exit `0` — `Kit verified. 50 cards, 44 detail texts, 24 image matches, 8 categories, 3 slides, 56 screenshots, 150 assets, 18 prompts.` Zero code comments found across `backend/` (`70` files), `frontend/`, and `artifacts/phase-16/*.mjs` (only 1 URL literal `http://localhost:5000/api/v1///` in untouched `frontend/tests/api-adapter.test.js:35`).

### Outstanding Decisions (from `docs/Decisions.md`)

- Owner sign-off of the `67` unresolved catalogue records (`backend/data/approved/catalogue.json` intentionally remains empty with `0` records until approved).
- Production `SESSION_SECRET` delivery via host secret manager, HTTPS termination for `ADMIN_COOKIE_SECURE=true`, and durable external upload volume backing `MEDIA_UPLOAD_DIR`.
- Production SMTP host credentials and verified mailbox/sender configuration.
- Shared rate-limit store (Redis) if deploying multiple Express instances.
- All earlier open media, font licensing, legal, social URL, WhatsApp, and mobile acceptance decisions from Phases 01–15 remain open before launch.

### Next Step

- Phase 17 | Redirects, responsive audit and release tests (`D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\prompts\17-qa.md`). Stop after Phase 16.


---

## Phase 17 | Redirects, responsive audit and release tests

- **Status:** Completed (local QA passed; production launch blocked on owner content/infra items listed in `artifacts/qa.md`)
- **Date:** 2026-12-29

### Scope Completed

- **147-row `Pages.csv` reconciliation (`artifacts/phase-17/reconcile-pages.mjs`):**
  - Classified all `147` unique routes from `reference/Pages.csv` into `pages-reconciliation.csv` and `pages-reconciliation.json`: `retained=68`, `redirect=2`, `retired=10`, `unresolved=67`.
  - Verified zero duplicates, zero redirect loops, zero redirects to `/`, and zero guessed equivalents for the `4` unverified `/service/*` redirect stubs or `67` unresolved routes.
- **Verified legacy redirects & reserved slugs:**
  - Added permanent `308` redirects in `frontend/next.config.mjs` for `/about`, `/about/` -> `/aboutus/` and `/blog`, `/blog/` -> `/blogs/`.
  - Added `"about"` and `"blog"` to `RESERVED_ROOT_SLUGS` in `frontend/src/lib/content/constants.js` and `backend/src/modules/cms/cms.validation.js`.
- **Canonical URLs, metadata, `sitemap.js` & `robots.js`:**
  - Created `frontend/src/lib/seo/metadata.js` (`resolveSiteUrl`, `buildCanonicalPath`, `buildAbsoluteUrl`, `buildPageMetadata`, `isSitemapEligibleEntry`, `isPublishedRecord`, `buildSitemapEntries`).
  - Added `metadataBase: new URL(resolveSiteUrl())` in `frontend/src/app/layout.js`.
  - Created dynamic `frontend/src/app/robots.js` (disallowing `/admin/` and `/api/`, advertising `${siteUrl}/sitemap.xml`) and `frontend/src/app/sitemap.js` (approved/published public content only; returns `[]` on empty store or outage).
  - Updated all `10` public `(site)` routes (`page.js`, `aboutus`, `products`, `blogs`, `contactus`, `[articleSlug]`, `service/[slug]`, `products/[slug]`, `product-category/[slug]`, `product-category/[slug]/page/[number]`) to emit canonicals and approved SEO metadata via `buildPageMetadata`.
- **Image optimizations & SEO unit tests:**
  - Removed `loading="eager"` from below-the-fold `<Image>` in `frontend/src/components/home/IndustriesStrip.js`.
  - Added `sizes="(min-width: 1024px) 320px, 100vw"` to product type `<Image>` in `frontend/src/components/catalogue/ProductDetailView.js`.
  - Added `frontend/tests/seo-redirects.test.js` (`6` tests covering `resolveSiteUrl`, canonical normalization, metadata precedence, empty/published sitemap filtering, and verified redirect invariants).
- **Playwright QA & visual responsive audit:**
  - Installed `playwright-core` as a `devDependency` in `frontend/` (uses local Chrome executable, zero browser downloads).
  - Built and ran `artifacts/phase-17/run-playwright-qa.mjs` against isolated ports (`:3100` / `:5100`) and MongoDB `7.0.16` memory server (leaving pre-existing user servers on `:3000` / `:5000` untouched).
  - Produced `artifacts/qa.md` with full route results, screenshots, measured local lab performance metrics (no invented scores), issues by severity, unapproved content inventory, and launch blockers.

### Files Created / Modified

- Modified: `frontend/next.config.mjs`, `frontend/package.json`, `frontend/package-lock.json`, `frontend/src/lib/content/constants.js`, `frontend/src/app/layout.js`, `frontend/src/app/(site)/page.js`, `frontend/src/app/(site)/aboutus/page.js`, `frontend/src/app/(site)/products/page.js`, `frontend/src/app/(site)/blogs/page.js`, `frontend/src/app/(site)/contactus/page.js`, `frontend/src/app/(site)/[articleSlug]/page.js`, `frontend/src/app/(site)/service/[slug]/page.js`, `frontend/src/app/(site)/products/[slug]/page.js`, `frontend/src/app/(site)/product-category/[slug]/page.js`, `frontend/src/app/(site)/product-category/[slug]/page/[number]/page.js`, `frontend/src/components/home/IndustriesStrip.js`, `frontend/src/components/catalogue/ProductDetailView.js`, `backend/src/modules/cms/cms.validation.js`
- Created: `frontend/src/lib/seo/metadata.js`, `frontend/src/app/robots.js`, `frontend/src/app/sitemap.js`, `frontend/tests/seo-redirects.test.js`
- Created (gitignored): `artifacts/qa.md`, `artifacts/phase-17/reconcile-pages.mjs`, `artifacts/phase-17/pages-reconciliation.csv`, `artifacts/phase-17/pages-reconciliation.json`, `artifacts/phase-17/run-playwright-qa.mjs`, `artifacts/phase-17/qa-results.json`, `artifacts/phase-17/screenshots/*.png` (`18` screenshots)
- Modified: `PROGRESS.md`

### Exact Windows PowerShell Commands & Verified Outcomes

1. **Reconciliation script**
   ```powershell
   node artifacts/phase-17/reconcile-pages.mjs
   ```
   Outcome: exit `0` — `Reconciled 147 Pages.csv rows: retained=68, redirect=2, retired=10, unresolved=67`.

2. **Backend lint, full test suite, and approved content validation**
   ```powershell
   Set-Location backend; npm run lint; if ($LASTEXITCODE -eq 0) { npm test }; if ($LASTEXITCODE -eq 0) { npm run validate:content }
   ```
   Outcome: exit `0` — `Syntax and zero-comment checks passed on 70 JS files.`; `tests 50 / suites 11 / pass 50 / fail 0`; `validate:content` `valid: true` (`approved/catalogue.json`, `0` records).

3. **Frontend unit tests, ESLint, production build, and bundle isolation**
   ```powershell
   Set-Location frontend; npm test; if ($LASTEXITCODE -eq 0) { npm run lint }; if ($LASTEXITCODE -eq 0) { npm run build }
   $hits = Get-ChildItem -Path "frontend\.next\server" -Recurse -File -Include "*.js","*.json","*.html" | Select-String -Pattern "Square Nuts|catalogue-fixture\.json|grid-001" -List; if ($hits) { exit 1 } else { Write-Output "BUNDLE_ISOLATION_OK: 0 matches" }
   ```
   Outcome: exit `0` — `tests 23 / suites 7 / pass 23 / fail 0`; ESLint `0` errors / `0` warnings; Next.js `16.5.3` Turbopack build succeeded in `4.3s` (`ƒ /robots.txt`, `ƒ /sitemap.xml`); `BUNDLE_ISOLATION_OK: 0 matches`.

4. **Build kit integrity & zero-comment check**
   ```powershell
   node "D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\verify.mjs"
   ```
   Outcome: exit `0` — `Kit verified. 50 cards, 44 detail texts, 24 image matches, 8 categories, 3 slides, 56 screenshots, 150 assets, 18 prompts.`; zero-comment scan across `21` Phase 17 files returned `HITS 0`.

5. **Playwright desktop, mobile touch, responsive (360–1920px), a11y, perf & offline suite**
   ```powershell
   node artifacts/phase-17/run-playwright-qa.mjs
   ```
   Outcome: exit `0` — `PHASE17_QA_DONE`:
   - Stage A (empty approved DB): `/robots.txt` `200`, `/sitemap.xml` `0` `<loc>` entries, `/` `200` `page-empty-state`.
   - Redirects: `/about/` -> `308` `/aboutus/` (`200`), `/blog/` -> `308` `/blogs/` (`200`), `/about` & `/blog` reach targets in 2 hops, no loops.
   - `404` probes: `9/9` retired/unresolved routes returned `404`.
   - Stage B (seeded in-memory preview DB): `/sitemap.xml` `68` unique URLs (`0` forbidden), `10/10` retained routes `200` with canonicals/titles/descriptions/single `<h1>`/`0` missing alt/`0` broken images, `0` console/page/network errors.
   - Desktop keyboard & reduced motion: skip link `#main-content`, Products menu `9` items + `Escape` focus restore, hero `ArrowRight`/`ArrowLeft`, `reducedMotion: "reduce"` -> `data-autoplay-paused="true"`.
   - Forms: contact `4` `role="alert"` + `role="status"` receipt; product `2` `role="alert"` + `role="status"` receipt.
   - Mobile touch (`390x844`, `hasTouch: true`): drawer tap open + `Escape` close + focus restore, hero swipe `"0"` -> `"1"`, `FloatingActions` non-overlap (`764 <= 776`).
   - Responsive sweep: `0` horizontal overflow across `36` checks (`360`, `390`, `768`, `1024`, `1440`, `1920px` × `6` routes).
   - Lab performance on `/` (local loopback only, no invented scores): Desktop `lcpMs: 124`, `cls: 0`, `w=1920&q=75` (`naturalWidth: 1237`); Mobile `lcpMs: 124`, `cls: 0`, `w=640&q=75` (`naturalWidth: 390`); font `Plus Jakarta Sans`.
   - Offline Stage C: `/contactus/` showed `contact-error-banner` preserving fields; `/products/` returned `500` with `api-error-state` and `0` product cards.
   - Visually inspected `11` screenshots (`home-360`..`home-1920`, `mobile-drawer-open-390`, `products-1440`, `detail-square-nuts-390`, `desktop-offline-products-1440`, `desktop-offline-contact-1440`).
   - *(Browser enquiry POST used Playwright `page.route` forwarding to `:5100` to avoid modifying the running `:5000` dev server; first two runs resolved `mongoCatalogueStore` empty-cache restart, `binary: { version: "7.0.16" }`, indicator focus, and receipt `data-testid` selectors.)*

### Open Issues Found in Visual Review & Launch Blockers

- **Medium UI polish:** At `768px` (`home-768.png`), the circular hero `<` / `>` arrow buttons slightly overlap the edges of the hero description text (`"innovative"` and `"succeed"`).
- **Critical infra/deployment blockers:** Update Vercel `API_INTERNAL_URL` to include `/api/v1`, mitigate Render free-tier ~42s cold start (exceeds `MAX_API_TIMEOUT_MS = 30000`), rotate MongoDB Atlas password shown in earlier screenshots, and provision production SMTP/mailbox/DNS, `SESSION_SECRET`, HTTPS termination, durable upload storage, and backups.
- **Content/media approvals:** `67` unresolved `Pages.csv` routes, empty `backend/data/approved/catalogue.json`, `26` missing / `19` thumbnail-only product images, `5` featured category image subject/watermark/size issues, `6` missing detail HTML descriptions, `4` unverified blog dates/covers, `"60+"` claim, font license (`Circular Std`), social URLs, WhatsApp confirmation, legal/privacy copy, and accessibility trade-off of removing the hero pause button.

### Next Step

- Phase 17 complete; **do not push to remote** without instruction. Address the `768px` hero arrow padding polish, live deployment config/security blockers, and owner content/media sign-offs before final production release (Phase 18 if applicable). Stop after Phase 17.

---

## Phase 18 | Staging and launch runbook

- **Status:** Completed (local staging rehearsal passed; live staging and production cutover remain pending owner authorization and approvals)
- **Date:** 2026-12-30

### Scope Completed

- **Hosting, security & operations runbook (`docs/Staging-and-Launch-Runbook.md`):**
  - Documented the 4-component hosting topology: Next.js `16.5.3` runtime (`frontend/`), **always-on persistent** Express `^5.3.0` service (`backend/`, avoiding sleeping free-tier cold starts such as Render free-tier ~42s exceeding `MAX_API_TIMEOUT_MS = 30000`), in-process `startEnquiryMailWorker` (`backend/src/server.js`, atomic MongoDB leases + exponential backoff capped at `300000ms` + graceful `SIGTERM`/`SIGINT` drain), and managed MongoDB `7+` replica set (`mongodb+srv://` TLS).
  - Separated staging and production secrets/env tables, documenting every fail-closed `NODE_ENV=production` guard enforced by `backend/src/config/env.js` (rejects `ALLOW_PREVIEW_CONTENT=true`, `MAIL_MODE=capture`, `ADMIN_COOKIE_SECURE=false`, weak/`<32`-char `SESSION_SECRET`, `@example.test`/`@example.com` addresses, and DB names containing `dev`/`test`/`preview`), private `npm run admin:provision` commands, and rotation of the Atlas password exposed in earlier screenshots.
  - Documented install/build/start/graceful shutdown (including build-time `API_INTERNAL_URL` coupling in `frontend/next.config.mjs` `rewrites()`), health & readiness checks (`/api/v1/health`, `/api/v1/ready`, `/`, `/robots.txt`), same-origin routing with reference Nginx TLS/HSTS config, `MEDIA_UPLOAD_DIR` persistent volume requirements (`49` static files in `frontend/public/media/` + isolated upload storage served with `nosniff` and `CSP: default-src 'none'`), DNS SPF/DKIM/DMARC sender verification, automated backups + isolated `mongorestore` drill procedure, monitoring/alert thresholds, preserving the live site until staging acceptance, and rollback plan.
- **Content approval & final URL mapping checklist (`docs/Launch-Checklist.md`):**
  - Exact 15-item content/media/brand/legal/CMS sign-off table (`C-01`..`C-15`) covering empty `backend/data/approved/catalogue.json` (`0` records), `6` grid products missing legacy HTML, `26` missing + `19` thumbnail-only product images, `5` featured category image subject/watermark/size issues, `4` unverified blog dates/covers, `"60+"` claim, font license (`Circular Std` vs `Plus Jakarta Sans`), social URLs, WhatsApp number, legal/privacy copy, `768px` hero arrow polish, and staff account provisioning.
  - Exact `147`-route `Pages.csv` URL mapping table verified against `artifacts/phase-17/pages-reconciliation.json`: `68` retained (`200`), `2` verified `308` redirects (`/about/` -> `/aboutus/`, `/blog/` -> `/blogs/`), `10` retired (`404`, listed verbatim), and `67` unresolved (`404` default: **`58` non-grid `/products/*` + `9` non-`/products/`** listed verbatim; clarifies the earlier prose count of `59` in `artifacts/qa.md`).
  - Split staging acceptance into **Verified in Local Rehearsal** vs **Untested — Required on Authorized Live Staging Before Production Cutover**.
- **README & local staging rehearsal:**
  - Updated `README.md` with links to `docs/Staging-and-Launch-Runbook.md` and `docs/Launch-Checklist.md`.
  - Created zero-comment `artifacts/phase-18/rehearse-staging.mjs` and executed an isolated production-mode local rehearsal (`frontend: 3180`, `backend: 5180`, loopback SMTP sink on `127.0.0.1:60119`, MongoDB `7.0.16` memory server `brixton_staging_rehearsal`, restore target `brixton_staging_restore_check`).
  - Rebuilt `frontend/` cleanly with default `.env.local` afterward so `.next/` is not left targeting `:5180`.
  - Preserved pre-existing unstaged modification to `frontend/.env.example`. **No production changes, no Git pushes, no DNS changes, and no external email sends were performed.**

### Files Created / Modified

- Created: `docs/Staging-and-Launch-Runbook.md`
- Created: `docs/Launch-Checklist.md`
- Modified: `README.md`
- Modified: `PROGRESS.md`
- Created (gitignored): `artifacts/phase-18/rehearse-staging.mjs`, `artifacts/phase-18/rehearsal-report.json`, `artifacts/phase-18/rehearsal-backup.json`, `artifacts/phase-18/gravitas/{policy-decision,contract,evidence}.json`

### Rollback Triggers, Previous Build Identifiers & Database Restore Summary

- **Rollback triggers:** `/api/v1/ready` `503` > `2 min`, `5xx > 1%` over `5 min` / `API_TIMEOUT` storm, enquiry persistence failure, redirect loop or wrong canonical (`localhost` / `staging.`), unintended draft/admin/secret exposure, or critical desktop/mobile regression.
- **Previous build identifiers recorded:**
  - Git HEAD: `3d45ad7` (`feat: complete phase 17 SEO/redirects QA, hero layout polish, and Products hover mega-menu`; prior: `9a65bc5`, `87d3a89`)
  - Frontend `.next/BUILD_ID`: `4sNShxis3801K_PyhprmW` (pre-Phase-18 baseline) -> `6PvQ3XESn_HlavUYLLZZX` (isolated `:5180` rehearsal build) -> `61TDhJZnBduG5TgNyuKIo` (clean default build restored after rehearsal)
- **Database restore procedure (full commands in `docs/Staging-and-Launch-Runbook.md` Section 9 & 12):** Freeze Express writes, take a forensic dump first, restore the pre-release `mongodump` archive with `mongorestore --uri="$MONGODB_URI" --archive=... --gzip --drop` (always rehearsed first into isolated `brixton_restore_check` using `--nsFrom`/`--nsTo`), restore matching `MEDIA_UPLOAD_DIR` tarball if uploads were affected, restart Express, and verify `/api/v1/ready` `200` plus collection counts and enquiry integrity.

### Exact Windows PowerShell Commands & Verified Outcomes

1. **Isolated local staging rehearsal (`NODE_ENV=production`, real Next.js `rewrites()`, local loopback SMTP)**
   ```powershell
   node artifacts/phase-18/rehearse-staging.mjs
   ```
   Outcome: exit `0` — `PHASE18_REHEARSAL_OK {"rehearsalBuildId":"6PvQ3XESn_HlavUYLLZZX","enquiryId":"enq_6988e01334ef4abc82da27ebb22106a8","sitemapUrls":68,"backupBytes":144058}` *(first run failed only on selector `[data-testid="product-card"]`; updated to `[data-testid^="product-card-"]` and `#contact-*` form IDs and re-ran cleanly)*:
   - Health & readiness: `GET /api/v1/health` -> `200`, `GET /api/v1/ready` -> `200` (`database: "up"`, `catalogueStore: "up"`).
   - Page loads: `8/8` retained routes returned `200` with `1` `<h1>` each (`/`, `/products/`, `/product-category/fasteners-nuts/`, `/service/square-nuts/`, `/products/brass-reducers/`, `/aboutus/`, `/blogs/`, `/contactus/`); `consoleErrors: 0`, `pageErrors: 0`.
   - Filter state: `/products/` showed `50` cards; `/products/?category=fasteners-nuts` showed `12` cards and remained `12` after full page reload.
   - Enquiry & local SMTP worker: submitted contact enquiry via real Next.js same-origin rewrite `POST /api/v1/enquiries/` -> receipt rendered (`enq_6988e01334ef4abc82da27ebb22106a8`) -> `1` message captured on `127.0.0.1:60119` (`From: <staging-noreply@brixtonpower.internal>`, `To: <staging-test-inbox@brixtonpower.internal>`, `Reply-To: buyer@example.org`, matching subject) -> MongoDB `mailJob.state === "sent"` with `providerMessageId`.
   - Persistence & backup/restore drill: enquiry persisted intact after clean backend `SIGTERM` shutdown and restart; JSON backup (`144058` bytes) restored into isolated `brixton_staging_restore_check` with exact count parity across all `9` collections (`cms_categories: 8`, `cms_media: 0`, `cms_pages: 4`, `cms_posts: 4`, `cms_products: 50`, `cms_redirects: 0`, `cms_revisions: 1`, `cms_settings: 1`, `enquiries: 1`).
   - Redirects, SEO & `404`s: `/about/` -> `308 /aboutus/`, `/blog/` -> `308 /blogs/`, `/robots.txt` `200`, `/sitemap.xml` `200` (`68` unique URLs, `0` forbidden), `5/5` retired/unresolved probes returned `404`.

2. **Build kit, backend lint, tests & approved content check**
   ```powershell
   node "D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\verify.mjs"; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Set-Location "D:\all c\Desktop\brixtonpower\backend"; npm run lint; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run validate:content
   ```
   Outcome: exit `0` — `Kit verified. 50 cards, 44 detail texts, 24 image matches, 8 categories, 3 slides, 56 screenshots, 150 assets, 18 prompts.`; backend lint passed (`70` JS files); backend tests `50/50` passed (`11` suites); `validate:content` `valid: true` (`approved/catalogue.json`, `0` records).

3. **Frontend tests, ESLint, clean default build & zero-comment check**
   ```powershell
   Set-Location "D:\all c\Desktop\brixtonpower\frontend"; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run lint; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Write-Output "CLEAN_BUILD_ID:"; Get-Content ".next\BUILD_ID"; $hits = Select-String -Path "..\artifacts\phase-18\rehearse-staging.mjs" -Pattern '^\s*//|/\*|\*/|\s//'; if ($hits) { Write-Output "COMMENT_HITS: $($hits.Count)"; $hits } else { Write-Output "ZERO_COMMENT_HITS: 0" }
   ```
   Outcome: exit `0` — frontend tests `23/23` (`7` suites); ESLint `0` errors / `0` warnings; Next.js `16.5.3` Turbopack clean build succeeded in `740ms` (`CLEAN_BUILD_ID: 61TDhJZnBduG5TgNyuKIo`); `ZERO_COMMENT_HITS: 0`.

### Untested Live Staging / Production Steps (Not Run Locally)

- Managed hosting provisioning & always-on Express runtime (avoiding free-tier sleep/cold starts).
- Public HTTPS/TLS certificate termination, HSTS, and `Secure` admin cookies over HTTPS.
- Real DNS SPF, DKIM, and DMARC records on the owner's sender domain.
- External SMTP delivery to the owner's designated test mailbox (local rehearsal used a loopback SMTP sink only).
- Managed MongoDB Atlas daily snapshots / PITR restore drill and rotation of the exposed Atlas password.
- Persistent upload volume mount retention across backend redeploys (`MEDIA_UPLOAD_DIR`).
- External uptime monitoring and alert firing.
- Final DNS cutover (requires explicit written owner authorization).

### Outstanding Decisions (from `docs/Decisions.md` & `docs/Launch-Checklist.md`)

- **Hosting & security:** Approve Next.js / always-on Express / managed MongoDB hosts, rotate exposed Atlas DB password, decide single-instance vs multi-instance (Redis rate limiter + shared upload storage), provision secret managers, TLS, SPF/DKIM/DMARC, backups, monitoring, and initial staff emails/roles for `npm run admin:provision`.
- **Content, media & URL sign-offs:** Complete `docs/Launch-Checklist.md` (`C-01`..`C-15`, `10` retired `404`s, `9` unresolved non-`/products/` routes, `58` unresolved non-grid `/products/*` routes), including `backend/data/approved/catalogue.json` (`0` records), `6` missing detail HTML descriptions, `26` missing / `19` thumbnail-only product images, `5` featured category images, `4` blog dates/covers, `"60+"` claim, font license, social/WhatsApp confirmation, legal copy, `phone` optional vs required, hero pause control, and `768px` hero arrow padding polish.

### Next Step

- Stop after Phase 18. Await owner review of `docs/Staging-and-Launch-Runbook.md` and `docs/Launch-Checklist.md`, completion of content/media/URL approvals, and explicit authorization before provisioning live staging, sending external test emails, pushing to a remote, or cutting over production DNS.
