# Brixton Power Public API Examples

Base URL (local development): `http://localhost:5000/api/v1`

- Every response includes an `x-request-id` header (echoing a safe inbound `x-request-id` or generating a UUID).
- Success responses return `{ data, meta? }`.
- Error responses return `{ error: { code, message, fields?, details?, requestId } }` without stack traces or internal filesystem paths.
- Production mode (`NODE_ENV=production` or `ALLOW_PREVIEW_CONTENT=false`) serves only records with `approved: true` and `status: "published"` from `backend/data/approved/catalogue.json`.
- Preview mode (`ALLOW_PREVIEW_CONTENT=true` outside production) sets `Cache-Control: no-store` on all public read responses and serves draft records from gitignored `backend/data/preview/catalogue.json` for local verification only.

## Endpoint Summary

| Method | Path | Query / Params | Notes |
|---|---|---|---|
| `GET` | `/api/v1/health` | none | Liveness probe without credentials |
| `GET` | `/api/v1/ready` | none | Dependency readiness (`database`, `catalogueStore`); `503` when down |
| `GET` | `/api/v1/settings` | none | Allowlisted brand, contact, navigation, and footer settings |
| `GET` | `/api/v1/pages/:key` | `key`: lowercase page key (`home`, `aboutus`, `contactus`, `blogs`) | Structured page content |
| `GET` | `/api/v1/categories` | none | Ordered categories with visible `productCount` |
| `GET` | `/api/v1/products` | `category?`, `page?` (default `1`, max `10000`), `limit?` (default `50`, capped at `100`), `sort?` (`order` \| `name`) | Summary list only (omits `overview`, `types`, `sections`) |
| `GET` | `/api/v1/products/:prefix/:slug` | `prefix`: `service` \| `products`; `slug`: lowercase slug | Exact `/${prefix}/${slug}/` lookup with full `overview`, `types`, `sections` |
| `GET` | `/api/v1/posts` | `page?` (default `1`, max `10000`), `limit?` (default `9`, capped at `100`), `sort?` (`newest` \| `oldest`) | Summary list only (omits `bodyBlocks`); newest `publishedAt` first |
| `GET` | `/api/v1/posts/:slug` | `slug`: lowercase slug (reserved route slugs return `404`) | Full article including `bodyBlocks` |
| `GET` | `/api/v1/team/:slug` | `slug`: lowercase slug | Returns `404` unless `pages.aboutus.teamApproved === true` and member is visible |
| `POST` | `/api/v1/enquiries` | `Content-Type: application/json`, `Idempotency-Key`, `Origin` | Validates, resolves product/category, atomically persists enquiry + pending `mailJob`, returns `201` (or `200` replay) |

## Local Preview Startup (Windows PowerShell)

```powershell
Set-Location "D:\all c\Desktop\brixtonpower\backend"
$env:ALLOW_PREVIEW_CONTENT = "true"
npm start
```

## Health and Readiness

```powershell
curl.exe -i -H "x-request-id: sample-req-001" http://localhost:5000/api/v1/health
```

`200 OK`:

```json
{
  "data": {
    "status": "ok",
    "service": "brixton-power-backend",
    "timestamp": "2026-12-28T06:29:45.396Z"
  }
}
```

`GET /api/v1/ready` when database is disconnected (`503 Service Unavailable`):

```json
{
  "error": {
    "code": "SERVICE_UNAVAILABLE",
    "message": "Service dependencies are not ready",
    "details": {
      "database": "down",
      "catalogueStore": "up"
    },
    "requestId": "sample-req-001"
  }
}
```

## Categories

```powershell
curl.exe -s http://localhost:5000/api/v1/categories
```

`200 OK` (preview sample, first 2 of 8 categories shown):

```json
{
  "data": [
    {
      "id": "cat-agro-parts",
      "name": "Agro Parts",
      "slug": "agro-parts",
      "legacyPath": "/product-category/agro-parts/",
      "sortOrder": 1,
      "image": null,
      "productCount": 3,
      "status": "draft"
    },
    {
      "id": "cat-bolts",
      "name": "Bolts",
      "slug": "bolts",
      "legacyPath": "/product-category/bolts/",
      "sortOrder": 2,
      "image": null,
      "productCount": 10,
      "status": "draft"
    }
  ],
  "meta": {
    "total": 8
  }
}
```

## Products List (Summaries Only, Paginated)

```powershell
curl.exe -s "http://localhost:5000/api/v1/products?category=bolts&page=1&limit=2"
```

`200 OK` (`overview`, `types`, and `sections` omitted):

```json
{
  "data": [
    {
      "id": "grid-038",
      "slug": "nozzle",
      "legacyPath": "/service/nozzle/",
      "categorySlug": "bolts",
      "name": "Nozzle",
      "sortOrder": 38,
      "thumbnail": null,
      "featuredImage": null,
      "provisionalName": false,
      "detailStatus": "Present",
      "imageStatus": "Missing",
      "status": "draft",
      "seo": {
        "title": "Nozzle | Brixton Power",
        "description": "Nozzles are precision components designed to control, direct, or regulate the flow of liquids or gases in various systems. They are widely used in industrial, a"
      }
    },
    {
      "id": "grid-039",
      "slug": "automotive-fasteners",
      "legacyPath": "/service/automotive-fasteners/",
      "categorySlug": "bolts",
      "name": "Automotive Fasteners",
      "sortOrder": 39,
      "thumbnail": {
        "src": "/media/products/Brass-auto-Parts-300x141.png",
        "alt": "Automotive Fasteners",
        "width": 300,
        "height": 141
      },
      "featuredImage": null,
      "provisionalName": false,
      "detailStatus": "Present",
      "imageStatus": "Thumbnail only",
      "status": "draft",
      "seo": {
        "title": "Automotive Fasteners | Brixton Power",
        "description": "Automotive Fasteners are specialized fastening components designed to meet the demanding requirements of the automotive industry. They are used to securely asse"
      }
    }
  ],
  "meta": {
    "total": 10,
    "page": 1,
    "limit": 2,
    "category": "bolts"
  }
}
```

## Product Detail (Exact Prefix + Slug Lookup)

```powershell
curl.exe -s http://localhost:5000/api/v1/products/service/square-nuts
curl.exe -s http://localhost:5000/api/v1/products/products/brass-reducers
```

Returns `{ data: { id, slug, legacyPath, categorySlug, name, sortOrder, thumbnail, featuredImage, overview, types, sections, provisionalName, detailStatus, imageStatus, status, seo } }`.

- `/api/v1/products/service/square-nuts` resolves `grid-001` (`/service/square-nuts/`, `4` types, `4` sections).
- `/api/v1/products/products/brass-reducers` resolves `grid-049` (`/products/brass-reducers/`).
- Requesting `/api/v1/products/products/square-nuts` returns `404 NOT_FOUND` because the prefix does not match `/service/square-nuts/`.
- Two distinct products sharing the same `slug` under `/service/` and `/products/` resolve independently.

## Posts List (Summaries Only) and Article Detail

```powershell
curl.exe -s "http://localhost:5000/api/v1/posts?page=1&limit=2"
curl.exe -s http://localhost:5000/api/v1/posts/innovations-in-brass-manufacturing-from-foundry-to-global-markets
```

`200 OK` list response (`bodyBlocks` omitted):

```json
{
  "data": [
    {
      "id": "post-01",
      "title": "Innovations in Brass Manufacturing: From Foundry to Global Markets",
      "slug": "innovations-in-brass-manufacturing-from-foundry-to-global-markets",
      "legacyPath": "/innovations-in-brass-manufacturing-from-foundry-to-global-markets/",
      "cover": {
        "src": "/media/blog/blog4-768x361.webp",
        "alt": "Innovations in Brass Manufacturing: From Foundry to Global Markets",
        "width": 768,
        "height": 361
      },
      "excerpt": "Brass manufacturing has evolved significantly, combining traditional craftsmanship with modern technology. Brixton Power Pvt Ltd bridges this gap, bringing innovation to every step of the process.",
      "publishedAt": null,
      "status": "draft",
      "seo": {
        "title": "Innovations in Brass Manufacturing: From Foundry to Global Markets | Brixton Power",
        "description": "Brass manufacturing has evolved significantly, combining traditional craftsmanship with modern technology. Brixton Power Pvt Ltd bridges this gap, bringing inno"
      }
    },
    {
      "id": "post-02",
      "title": "5 Reasons to Choose Brixton Power for Your Brass & Metal Needs",
      "slug": "5-reasons-to-choose-brixton-power-for-your-brass-metal-needs",
      "legacyPath": "/5-reasons-to-choose-brixton-power-for-your-brass-metal-needs/",
      "cover": {
        "src": "/media/blog/blog2-1024x481.webp",
        "alt": "5 Reasons to Choose Brixton Power for Your Brass & Metal Needs",
        "width": 1024,
        "height": 481
      },
      "excerpt": "Selecting a reliable brass and metal manufacturer is critical for any industry. Brixton Power Pvt Ltd combines heritage, technology, and precision to meet global standards.",
      "publishedAt": null,
      "status": "draft",
      "seo": {
        "title": "5 Reasons to Choose Brixton Power for Your Brass & Metal Needs | Brixton Power",
        "description": "Selecting a reliable brass and metal manufacturer is critical for any industry. Brixton Power Pvt Ltd combines heritage, technology, and precision to meet globa"
      }
    }
  ],
  "meta": {
    "total": 4,
    "page": 1,
    "limit": 2
  }
}
```

## Settings, Pages, and Team

```powershell
curl.exe -s http://localhost:5000/api/v1/settings
curl.exe -s http://localhost:5000/api/v1/pages/home
curl.exe -s http://localhost:5000/api/v1/pages/aboutus
curl.exe -s http://localhost:5000/api/v1/pages/contactus
curl.exe -s http://localhost:5000/api/v1/pages/blogs
curl.exe -s http://localhost:5000/api/v1/team/atul-gosrani-2
```

In production against the empty versioned `backend/data/approved/catalogue.json`, these return `404 NOT_FOUND` until approved records are promoted.

## Error Examples

### Invalid Query (`422 Unprocessable Entity`)

```powershell
curl.exe -i -H "x-request-id: sample-req-001" "http://localhost:5000/api/v1/products?page=0"
```

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request parameters",
    "requestId": "sample-req-001",
    "fields": [
      {
        "field": "page",
        "message": "must be a positive integer between 1 and 10000"
      }
    ]
  }
}
```

### Disallowed Product Prefix (`422 Unprocessable Entity`)

```powershell
curl.exe -i -H "x-request-id: sample-req-001" http://localhost:5000/api/v1/products/admin/square-nuts
```

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request parameters",
    "requestId": "sample-req-001",
    "fields": [
      {
        "field": "prefix",
        "message": "must be \"service\" or \"products\""
      }
    ]
  }
}
```

### Malformed URL Encoding (`400 Bad Request`)

```powershell
curl.exe -i -H "x-request-id: sample-req-001" http://localhost:5000/api/v1/posts/%E0%A4%A
```

```json
{
  "error": {
    "code": "MALFORMED_REQUEST",
    "message": "Malformed request URL",
    "requestId": "sample-req-001"
  }
}
```

### Unavailable / Unpublished Record (`404 Not Found`)

```powershell
curl.exe -i -H "x-request-id: sample-req-001" http://localhost:5000/api/v1/settings
```

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Settings not found",
    "requestId": "sample-req-001"
  }
}
```

### Repository Outage (`503 Service Unavailable`)

```json
{
  "error": {
    "code": "SERVICE_UNAVAILABLE",
    "message": "Content repository is temporarily unavailable",
    "requestId": "sample-req-001"
  }
}
```

## Enquiries (`POST /api/v1/enquiries`)

Required headers:
- `Content-Type: application/json` (`415 UNSUPPORTED_MEDIA_TYPE` otherwise)
- `Idempotency-Key`: `8–128` characters (`[A-Za-z0-9._:-]`), generated per submission intent and reused on retries (`422 VALIDATION_ERROR` if missing/invalid)
- `Origin` matching `APP_ORIGIN` (required in production; cross-origin requests return `403 FORBIDDEN_ORIGIN`)

Tighter body size limit: `ENQUIRY_BODY_LIMIT` (default `16kb`, max `64kb`; larger bodies return `413 PAYLOAD_TOO_LARGE`).

Rate limit: `ENQUIRY_RATE_LIMIT_MAX` requests per `ENQUIRY_RATE_LIMIT_WINDOW_MS` (defaults `10` per `15m`; excess requests return `429 RATE_LIMITED` with `Retry-After`).

### Product Enquiry

```powershell
curl.exe -i -X POST http://localhost:5000/api/v1/enquiries `
  -H "Content-Type: application/json" `
  -H "Origin: http://localhost:3000" `
  -H "Idempotency-Key: prod-enquiry-0001" `
  -d '{"source":"product","email":"buyer@example.test","productId":"grid-001","message":"Please share available dimensions."}'
```

### Category Enquiry

```powershell
curl.exe -i -X POST http://localhost:5000/api/v1/enquiries `
  -H "Content-Type: application/json" `
  -H "Origin: http://localhost:3000" `
  -H "Idempotency-Key: cat-enquiry-0001" `
  -d '{"source":"category","email":"buyer@example.test","categorySlug":"bolts","message":"Please share bulk availability for brass bolts."}'
```

### Contact Enquiry

```powershell
curl.exe -i -X POST http://localhost:5000/api/v1/enquiries `
  -H "Content-Type: application/json" `
  -H "Origin: http://localhost:3000" `
  -H "Idempotency-Key: contact-enquiry-0001" `
  -d '{"source":"contact","name":"Test Buyer","email":"buyer@example.test","phone":"+91 98989 67165","subject":"Catalogue enquiry","message":"Please send your brass catalogue."}'
```

### Receipt Responses (`201 Created` / `200 OK` Idempotent Replay)

Persistence receipt does not claim email delivery has completed; notification delivery happens asynchronously via the lease-based retry worker (`backend/src/jobs/sendEnquiries.js`).

```json
{
  "data": {
    "id": "enq_<uuid>",
    "referenceId": "enq_<uuid>",
    "source": "product",
    "status": "received",
    "createdAt": "2026-12-28T06:59:00.000Z"
  },
  "meta": {
    "replayed": false
  }
}
```

### Common Enquiry Errors

- `403 FORBIDDEN_ORIGIN`: cross-origin `Origin`/`Referer`, or missing origin in production.
- `409 IDEMPOTENCY_CONFLICT`: same `Idempotency-Key` reused with a different request payload.
- `413 PAYLOAD_TOO_LARGE`: body exceeds `ENQUIRY_BODY_LIMIT`.
- `415 UNSUPPORTED_MEDIA_TYPE`: missing or non-JSON `Content-Type`.
- `422 VALIDATION_ERROR`: bad email/phone/lengths, unexpected recipient fields (`to`/`cc`/`bcc`), filled honeypot (`website`), header-injection characters, missing `Idempotency-Key`, or unknown/unpublished `productId`/`categorySlug`.
- `429 RATE_LIMITED`: request rate exceeded (`Retry-After` header returned).
- `503 SERVICE_UNAVAILABLE`: database or content repository unavailable.

### Private Operator Inspection (No CMS)

Inspect permanently failed (or retrying) mail jobs without exposing visitor message bodies, names, phone numbers, subjects, or full email addresses:

```powershell
Set-Location "D:\all c\Desktop\brixtonpower\backend"
npm run enquiries:failed
npm run enquiries:failed -- --include-retrying --limit 25
npm run enquiries:failed -- --requeue enq_<uuid>
```

## Optional CMS Admin Access (Phase 15)

All `/api/v1/admin/*` endpoints set `Cache-Control: no-store, no-cache, must-revalidate, private`, `Pragma: no-cache`, and `X-Robots-Tag: noindex, nofollow, noarchive`. Public registration does not exist.

- Mutating admin requests require same-origin `Origin`/`Referer` matching `APP_ORIGIN` (`403 CSRF_ORIGIN_MISMATCH`).
- `POST /api/v1/admin/session` requires `Content-Type: application/json` (`415`) and `X-CSRF-Intent: admin-login` (`403 CSRF_HEADER_REQUIRED`).
- Authenticated mutating endpoints (`DELETE /api/v1/admin/session`, `POST /api/v1/admin/sessions/revoke-all`) require `X-CSRF-Token: <CSRF_TOKEN>` (`403 CSRF_TOKEN_INVALID`).
- Sessions use `brixton_admin_session` (`HttpOnly; Secure; SameSite=Strict; Path=/`), storing only the SHA-256 `tokenHash` in MongoDB `admin_sessions` with absolute (`ADMIN_SESSION_TTL_MS`) and idle (`ADMIN_SESSION_IDLE_TTL_MS`) expiry.

### Provision First Administrator (Private Server CLI)

No default password exists. Do not pass passwords as CLI arguments (`--password` / `-p` are rejected). Provide via environment variable or stdin and clear the variable immediately afterward:

```powershell
Set-Location "D:\all c\Desktop\brixtonpower\backend"
$env:ADMIN_BOOTSTRAP_PASSWORD = "<STRONG_UNIQUE_PASSWORD>"
npm run admin:provision -- --email admin@example.test --name "Primary Admin"
Remove-Item Env:ADMIN_BOOTSTRAP_PASSWORD
```

Provision additional least-privilege staff accounts (`editor` or `enquiry_reviewer`) with `--allow-additional`:

```powershell
$env:ADMIN_BOOTSTRAP_PASSWORD = "<STRONG_UNIQUE_PASSWORD>"
npm run admin:provision -- --email editor@example.test --name "Content Editor" --role editor --allow-additional
Remove-Item Env:ADMIN_BOOTSTRAP_PASSWORD
```

Deactivate an account and revoke all active sessions immediately:

```powershell
npm run admin:provision -- --deactivate editor@example.test
```

### Login (`POST /api/v1/admin/session`)

```powershell
curl.exe -i -X POST http://localhost:5000/api/v1/admin/session `
  -H "Content-Type: application/json" `
  -H "Origin: http://localhost:3000" `
  -H "X-CSRF-Intent: admin-login" `
  -d '{"email":"admin@example.test","password":"<PASSWORD>"}'
```

Response (`200 OK`, with `Set-Cookie: brixton_admin_session=<SESSION_COOKIE>; Path=/; Max-Age=28800; HttpOnly; Secure; SameSite=Strict`):

```json
{
  "data": {
    "user": {
      "id": "adm_<uuid>",
      "email": "admin@example.test",
      "name": "Primary Admin",
      "role": "admin",
      "permissions": [
        "session:read",
        "catalogue:read",
        "catalogue:write",
        "enquiries:read",
        "enquiries:write",
        "settings:write",
        "users:manage"
      ],
      "active": true,
      "lastLoginAt": "2026-12-28T13:47:50.000Z",
      "createdAt": "2026-12-28T13:47:48.000Z",
      "updatedAt": "2026-12-28T13:47:48.000Z"
    },
    "csrfToken": "<CSRF_TOKEN>",
    "expiresAt": "2026-12-28T21:47:50.000Z"
  }
}
```

### Session Identity, Access Matrix, Staff List, and Logout

```powershell
curl.exe -i http://localhost:5000/api/v1/admin/session -H "Cookie: brixton_admin_session=<SESSION_COOKIE>"
curl.exe -i http://localhost:5000/api/v1/admin/access -H "Cookie: brixton_admin_session=<SESSION_COOKIE>"
curl.exe -i http://localhost:5000/api/v1/admin/users -H "Cookie: brixton_admin_session=<SESSION_COOKIE>"
curl.exe -i -X DELETE http://localhost:5000/api/v1/admin/session `
  -H "Origin: http://localhost:3000" `
  -H "Cookie: brixton_admin_session=<SESSION_COOKIE>" `
  -H "X-CSRF-Token: <CSRF_TOKEN>"
```

### Common Admin Auth Errors

- `401 UNAUTHENTICATED`: missing, invalid, logged-out, idle-expired, or absolute-expired session (also returned for unauthenticated probes to `/api/v1/admin/*`).
- `401 INVALID_CREDENTIALS`: unknown, inactive, or wrong-password login attempt (uniform timing via dummy scrypt verify).
- `403 CSRF_ORIGIN_MISMATCH` / `CSRF_HEADER_REQUIRED` / `CSRF_TOKEN_INVALID`: missing or invalid origin/intent/CSRF token.
- `403 FORBIDDEN`: authenticated role lacks required permission (for example `editor` or `enquiry_reviewer` calling `GET /api/v1/admin/users`).
- `415 UNSUPPORTED_MEDIA_TYPE`: missing or non-JSON `Content-Type` on `POST` endpoints.
- `429 RATE_LIMITED`: repeated login attempts exceeded `ADMIN_LOGIN_RATE_LIMIT_MAX` (`Retry-After` returned).
- `503 SERVICE_UNAVAILABLE`: authentication database store unavailable.

## Optional CMS Content Editing, Media, Redirects & History (Phase 16)

All Phase 16 endpoints require a valid `brixton_admin_session` cookie (`401 UNAUTHENTICATED`), enforce `Cache-Control: no-store` and `X-Robots-Tag: noindex, nofollow, noarchive`, and enforce least-privilege RBAC (`403 FORBIDDEN`). All mutating endpoints (`POST`, `PATCH`, `DELETE`) also require same-origin `Origin` and `X-CSRF-Token: <CSRF_TOKEN>`.

- **`admin` + `editor`:** categories, products, posts, pages, media uploads, redirects (`catalogue:read`, `catalogue:write`).
- **`admin` only:** site and contact settings (`settings:write`).
- **`admin` + `enquiry_reviewer`:** enquiry list, detail, and status updates (`enquiries:read`, `enquiries:write`).
- **All authenticated roles:** `GET /api/v1/admin/history` scoped to entity types permitted by the caller's role (visitor enquiry message bodies are never stored in history).

### Seed MongoDB Idempotently

```powershell
Set-Location "D:\all c\Desktop\brixtonpower\backend"
npm run cms:seed -- --dry-run
npm run cms:seed
```

`CONTENT_STORE_MODE=mongo` is the backend default. `--stage preview` and `--publish-all` are rejected when `NODE_ENV=production`. Re-running `cms:seed` skips existing IDs without overwriting staff edits.

### Categories, Products, Posts, Pages & Settings

```powershell
curl.exe -i -X POST http://localhost:5000/api/v1/admin/categories `
  -H "Content-Type: application/json" `
  -H "Origin: http://localhost:3000" `
  -H "Cookie: brixton_admin_session=<SESSION_COOKIE>" `
  -H "X-CSRF-Token: <CSRF_TOKEN>" `
  -d '{"name":"Test Fittings","slug":"test-fittings","status":"draft"}'

curl.exe -i -X PATCH http://localhost:5000/api/v1/admin/products/<PRODUCT_ID> `
  -H "Content-Type: application/json" `
  -H "Origin: http://localhost:3000" `
  -H "Cookie: brixton_admin_session=<SESSION_COOKIE>" `
  -H "X-CSRF-Token: <CSRF_TOKEN>" `
  -d '{"expectedVersion":1,"status":"published"}'

curl.exe -i -X POST http://localhost:5000/api/v1/admin/categories/reorder `
  -H "Content-Type: application/json" `
  -H "Origin: http://localhost:3000" `
  -H "Cookie: brixton_admin_session=<SESSION_COOKIE>" `
  -H "X-CSRF-Token: <CSRF_TOKEN>" `
  -d '{"ids":["<CAT_ID_1>","<CAT_ID_2>"]}'

curl.exe -i "http://localhost:5000/api/v1/redirects/resolve?path=%2Fservice%2Fold-slug%2F"
```

- Optimistic concurrency checks `expectedVersion` (`409 VERSION_CONFLICT` on stale updates; note `reorder` and category-slug cascades increment `version`).
- Deleting a category with linked products returns `409 CATEGORY_IN_USE`.
- `DELETE /api/v1/admin/products/:id` or `posts/:id` auto-archives previously published or referenced records (`archived: true`) and hard-deletes only unlinked drafts (`deleted: true`).
- Publishing a post requires a verified ISO `publishedAt` date (`422 VALIDATION_ERROR` otherwise).
- Settings reject `/admin` and `/api` paths in public navigation and footer CTA hrefs (`422`), and derive safe `mailto:`, `tel:`, and `https://wa.me/` links server-side.

### Authenticated Media Upload & Protected Serving

Uploads accept raw raster image bodies (`image/webp`, `image/png`, `image/jpeg` only; SVG/XML/HTML rejected with `415`/`422`), enforce magic-byte verification, `32..6000 px`, `<= 25M` pixels, and `MEDIA_UPLOAD_MAX_BYTES` (default `5 MB`, `413` above limit). Files are stored under gitignored `MEDIA_UPLOAD_DIR` (`backend/storage/media/uploads`) and served at `GET /media/uploads/:fileName` with `X-Content-Type-Options: nosniff` and `Content-Security-Policy: default-src 'none'`.

```powershell
curl.exe -i -X POST http://localhost:5000/api/v1/admin/media `
  -H "Content-Type: image/png" `
  -H "Origin: http://localhost:3000" `
  -H "Cookie: brixton_admin_session=<SESSION_COOKIE>" `
  -H "X-CSRF-Token: <CSRF_TOKEN>" `
  -H "X-Media-Alt: Precision brass valve" `
  --data-binary "@valve.png"
```

Deleting a media asset referenced by any category, product, post, page, or settings record returns `409 MEDIA_IN_USE`.

### Enquiries Status Workflow & History

```powershell
curl.exe -i "http://localhost:5000/api/v1/admin/enquiries?status=received" `
  -H "Cookie: brixton_admin_session=<SESSION_COOKIE>"

curl.exe -i -X PATCH http://localhost:5000/api/v1/admin/enquiries/<ENQUIRY_ID> `
  -H "Content-Type: application/json" `
  -H "Origin: http://localhost:3000" `
  -H "Cookie: brixton_admin_session=<SESSION_COOKIE>" `
  -H "X-CSRF-Token: <CSRF_TOKEN>" `
  -d '{"expectedVersion":1,"status":"in_review"}'

curl.exe -i "http://localhost:5000/api/v1/admin/history?limit=25" `
  -H "Cookie: brixton_admin_session=<SESSION_COOKIE>"
```
