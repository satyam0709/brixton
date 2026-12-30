# Brixton Power — Content Approval & Final URL Mapping Checklist

- **Purpose:** Exact owner sign-off checklist required before publishing content or cutting DNS over from the current website.
- **Companion runbook:** [`docs/Staging-and-Launch-Runbook.md`](Staging-and-Launch-Runbook.md)
- **Full route dataset:** `artifacts/phase-17/pages-reconciliation.csv` (`147` unique rows from `reference/Pages.csv`)
- **Current production safety state:** `backend/data/approved/catalogue.json` intentionally contains **`0` records** until owner sign-off.

> **Count note:** Exact programmatic check of `artifacts/phase-17/pages-reconciliation.json` shows `67` unresolved routes = **`58` non-grid `/products/*` routes + `9` non-`/products/` routes** (`1` misspelled category, `1` `/proudcts/` typo, `4` unverified `/service/*` redirect stubs, `3` `/team/*` routes).

---

## 1. Content & Catalogue Approval Checklist

| Status | ID | Item | Exact Scope / Reference | Owner Sign-Off |
|---|---|---|---|---|
| [ ] | C-01 | **Approve & publish catalogue records** | Populate `backend/data/approved/catalogue.json` (or publish via `/admin/` CMS in staging). Confirm all `50` grid records and `8` categories belong in launch scope. | Name / Date |
| [ ] | C-02 | **Missing detail HTML (6 grid products)** | Supply approved copy/specs and final titles for the 6 provisional slug-derived items: `/service/flange-nuts/`, `/service/gas-valves/`, `/service/hose-connectors/`, `/service/rings/`, `/service/sprinkler-parts/`, `/service/stoppers/`. | Name / Date |
| [ ] | C-03 | **Spelling & category audit** | Confirm corrections/assignments: `Brass Terminsal` spelling, `Fastners` -> `Fasteners Nuts`, `Auto Parts` returning Electric Terminals, and whether `Brass Auto Parts` stays in the footer and category list. | Name / Date |
| [ ] | C-04 | **Missing & thumbnail-only product images** | Supply original full-res, watermark-free photos for **`26` missing product images** (currently `"IMAGE PENDING"`) and **`19` thumbnail-only (`300x141`) products** (only `5` have larger filename matches). | Name / Date |
| [ ] | C-05 | **Featured category images (5 homepage tiles)** | Replace/approve all `5` `200x200` recovered category images: `32595-1_converted.webp` (Brass Electric Parts — currently wood screws), `2148816428-1_converted.webp` (Fasteners Nuts — currently circuit board probe), `image-106_converted.webp` (Brass Hardware Parts — faint `"RMS"` watermark), plus `132625-1_converted.webp` and `image-107_converted.webp`. | Name / Date |
| [ ] | C-06 | **Background banner & map textures** | Supply approved originals (or approve CSS fallback gradients) for missing `page-banner-1.jpg` (`InnerBanner`) and `Map-1.png` (`ContactStrip`). | Name / Date |
| [ ] | C-07 | **Blog posts (4 articles)** | Supply verified `publishedAt` ISO dates (required by CMS before publishing) and approved cover images for: `/innovations-in-brass-manufacturing-from-foundry-to-global-markets/`, `/5-reasons-to-choose-brixton-power-for-your-brass-metal-needs/`, `/how-brass-components-are-revolutionizing-global-industries/`, `/the-legacy-of-excellence-in-brass-and-metal-manufacturing/`. | Name / Date |
| [ ] | C-08 | **Marketing claims & certificates** | Confirm `"60+ Years of Strength"` claim (combined experience vs incorporation date `14th August 2025`), export/quality certificates, and counter figures. | Name / Date |
| [ ] | C-09 | **Typography / font license** | Confirm commercial license for `Circular Std` or formally approve staying on `Plus Jakarta Sans` (`next/font/google`). | Name / Date |
| [ ] | C-10 | **Contact, WhatsApp, video & social URLs** | Confirm official phone, email, address, whether `+91 98989 67165` supports WhatsApp Business enquiries, company video asset/URL, and verified Instagram/LinkedIn/YouTube URLs (currently non-navigating icons). | Name / Date |
| [ ] | C-11 | **Legal, privacy & enquiry retention policy** | Provide approved Privacy Policy / Terms copy (if required) and retention/deletion period for submitted enquiries and staff audit logs. | Name / Date |
| [ ] | C-12 | **Homepage header mode & mobile sign-off** | Confirm default homepage header (`minimal` vs `full`), approve desktop/mobile (`360px` / `390px`) layouts (note: no legacy mobile screenshots were supplied), and confirm `768px` hero arrow spacing polish (`home-768.png` overlap noted in `artifacts/qa.md`). | Name / Date |
| [ ] | C-13 | **Optional `phone` field on contact form** | Confirm whether `phone` stays optional or becomes required on `/contactus/`. | Name / Date |
| [ ] | C-14 | **Hero autoplay pause control** | Review accessibility trade-off if pause control was modified/removed vs `prefers-reduced-motion` support. | Name / Date |
| [ ] | C-15 | **Staff CMS accounts & roles** | Confirm initial email addresses and least-privilege roles (`admin`, `editor`, `enquiry_reviewer`) to provision privately via `npm run admin:provision`. | Name / Date |

---

## 2. Final URL Mapping Checklist (`147` Legacy `Pages.csv` Routes)

### Summary Breakdown

| Disposition | Count | Expected HTTP | Action Required |
|---|---:|---:|---|
| **Retained** | `68` | `200` | `5` core routes (`/`, `/aboutus/`, `/products/`, `/blogs/`, `/contactus/`), `8` grid categories + `/product-category/brass-hardware-parts/page/2/`, `50` grid products (`49` `/service/*` + `/products/brass-reducers/`), `4` blog posts (pending verified dates). |
| **Verified Redirect** | `2` | `308` | `/about/` -> `/aboutus/` and `/blog/` -> `/blogs/` (configured in `frontend/next.config.mjs`; `about` and `blog` reserved in `RESERVED_ROOT_SLUGS`). No loops, no redirects to `/`. |
| **Retired (No Redirect)** | `10` | `404` | Listed verbatim below — owner confirms permanent `404` is acceptable. |
| **Unresolved (Pending Decision)** | `67` | `404` (default) | **`58`** non-grid `/products/*` routes + **`9`** non-`/products/` routes listed below. Owner selects: **Publish**, **Verified `308` Target**, or **Confirm `404`**. |
| **Total** | **`147`** | — | Exact match to `reference/Pages.csv` (`0` duplicates). |

### A. Retired Routes (`10` — Confirm `404`)

| Approve `404` | Legacy Route | Reason |
|---|---|---|
| [ ] | `/category/uncategorized/` | Default WordPress uncategorized archive |
| [ ] | `/product-category/brass-auto-parts/page/2/` | Empty pagination (`1` grid item <= `12`/page) |
| [ ] | `/product-category/brass-electric-parts/page/2/` | Empty pagination (`1` grid item <= `12`/page) |
| [ ] | `/product-category/fasteners-nuts/page/2/` | Empty pagination (`12` grid items <= `12`/page) |
| [ ] | `/product-category/sanitary-parts/page/2/` | Empty pagination (`1` grid item <= `12`/page) |
| [ ] | `/service/` | Legacy CPT index |
| [ ] | `/service/page/2/` | Legacy CPT pagination |
| [ ] | `/service/page/3/` | Legacy CPT pagination |
| [ ] | `/service/page/11/` | Legacy CPT pagination |
| [ ] | `/service-category/brass-fasteners/` | Legacy CPT taxonomy |

### B. Unresolved Non-`/products/` Routes (`9` — Owner Disposition Required)

| Legacy Route | Group | Current Status | Owner Decision (`Publish` / `308 -> <exact target>` / `404`) |
|---|---|---|---|
| `/product-category/enginerring-parts/` | Misspelled category | `404` | `[ ] 404  [ ] 308 -> _________  [ ] Publish` |
| `/proudcts/brass-forging-parts/` | Misspelled `/proudcts/` path | `404` | `[ ] 404  [ ] 308 -> _________  [ ] Publish` |
| `/service/bathroom-fittings/` | Unverified redirect stub | `404` | `[ ] 404  [ ] 308 -> _________` |
| `/service/connectors/` | Unverified redirect stub | `404` | `[ ] 404  [ ] 308 -> _________` |
| `/service/silver-golden-brass-sanitary-male-female-parts/` | Unverified redirect stub | `404` | `[ ] 404  [ ] 308 -> _________` |
| `/service/valves/` | Unverified redirect stub | `404` | `[ ] 404  [ ] 308 -> _________` |
| `/team/atul-gosrani-2/` | Team profile (`teamApproved` unset) | `404` | `[ ] 404  [ ] 308 -> _________  [ ] Publish` |
| `/team/darshan-gosrani/` | Team profile (`teamApproved` unset) | `404` | `[ ] 404  [ ] 308 -> _________  [ ] Publish` |
| `/team/hemlata-gosrani-2/` | Team profile (`teamApproved` unset) | `404` | `[ ] 404  [ ] 308 -> _________  [ ] Publish` |

### C. Unresolved Non-Grid `/products/*` Routes (`58` — Owner Disposition Required)

Export full row-by-row sign-off sheet from `artifacts/phase-17/pages-reconciliation.csv` (filter `outcome === "unresolved"` and `route` starting with `/products/`). Note: do **not** map unknown `/products/*` URLs to `/` or unrelated products; confirm each as `Publish`, exact `308` equivalent, or `404`.

- [ ] Reviewed all `58` non-grid `/products/*` rows in `artifacts/phase-17/pages-reconciliation.csv` and recorded final disposition (`Publish` / verified `308` / `404`).

---

## 3. Infrastructure, Security & Staging Acceptance Sign-Off

### A. Verified in Local Rehearsal (Phase 18 — Loopback Only)

See `artifacts/phase-18/rehearsal-report.json` and `PROGRESS.md` (Phase 18) for exact measured command output.

- [x] `NODE_ENV=production` fail-closed env validation with `CONTENT_STORE_MODE=mongo`, `ALLOW_PREVIEW_CONTENT=false`, `MAIL_MODE=smtp`, `ADMIN_COOKIE_SECURE=true`, strong 64-hex `SESSION_SECRET`, and `brixton_staging_rehearsal` DB name.
- [x] `GET /api/v1/health` (`200`) and `GET /api/v1/ready` (`200`).
- [x] Public page loads (`200`, `0` console/page errors) on isolated `next start` + Express + MongoDB `7.0.16`.
- [x] Category filter state (`/products/?category=fasteners-nuts`) verified and preserved across page reload.
- [x] One contact enquiry submitted via real Next.js same-origin rewrite `POST /api/v1/enquiries/` -> persisted in MongoDB -> worker delivered over **local loopback SMTP** -> verified `mailJob.state === "sent"`, `providerMessageId`, and headers (`From`, `To`, `Reply-To`).
- [x] DB persistence verified across backend restart + local JSON export/restore rehearsal into isolated `brixton_staging_restore_check` database.
- [x] Verified `308` redirects (`/about/` -> `/aboutus/`, `/blog/` -> `/blogs/`), `robots.txt`, `sitemap.xml` (`68` unique URLs, `0` forbidden), and `404` probes.

### B. Untested — Required on Authorized Live Staging Before Production Cutover

- [ ] **Owner hosting & DB approval:** Provision always-on Express host (no sleeping free tier), Next.js runtime, persistent upload volume (`MEDIA_UPLOAD_DIR`), and managed MongoDB `7+` replica set (separate staging & production DBs).
- [ ] **Rotate exposed MongoDB Atlas password** (noted in `artifacts/qa.md` from earlier screenshots).
- [ ] **Separate secret managers:** Populate unique staging and production `SESSION_SECRET`, `MONGODB_URI`, `SMTP_USER`/`SMTP_PASS`, `API_INTERNAL_URL` (must include `/api/v1`), `SITE_URL`, and `APP_ORIGIN`.
- [ ] **TLS / HTTPS & security headers:** Confirm valid certificates, HTTP -> HTTPS redirect, HSTS, `Secure` admin cookies over HTTPS, and staging `noindex` / Basic Auth protection.
- [ ] **Real DNS sender verification:** Add SPF, DKIM, and DMARC records for the sending domain; confirm `MAIL_FROM` verified with SMTP provider.
- [ ] **Real test-mailbox delivery:** Submit one staging enquiry to the owner's **designated test mailbox** and verify inbox receipt (not spam), `From`, `To`, `Reply-To`, and MongoDB `mailJob.state === "sent"`.
- [ ] **Managed backup & PITR restore drill:** Run `mongodump` / managed snapshot + `MEDIA_UPLOAD_DIR` tarball backup and rehearse `mongorestore` into `brixton_restore_check`.
- [ ] **Monitoring & alerts live:** Configure uptime probes (`/api/v1/health`, `/api/v1/ready`, `/`), `5xx` / `503` / `429` / `API_TIMEOUT` alerts, disk alerts on `MEDIA_UPLOAD_DIR`, cert expiry alerts, and permanent mail failure alerts (`Enquiry mail permanently failed`).
- [ ] **Single vs multi-instance scaling check:** If deploying `> 1` Express instance, provision shared rate-limit store (Redis) and shared persistent upload storage first.
- [ ] **Record previous build identifiers & rollback owner:** Populate the table in `docs/Staging-and-Launch-Runbook.md` Section 12 and confirm DNS TTL lowered to `300s` before cutover.
- [ ] **Explicit written owner launch authorization** obtained before changing live DNS, sending external email, or modifying production data.
