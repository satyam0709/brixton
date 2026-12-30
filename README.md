# Brixton Power

Local repository for the Brixton Power B2B brass manufacturing catalogue (Next.js App Router frontend + separate Express JavaScript backend).

## Paths and Toolchain

- Project root: `D:\all c\Desktop\brixtonpower`
- Build kit root: `D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower`
- Node.js: `v22.20.0`
- npm: `10.9.3`
- Frontend local URL: `http://localhost:3000`
- Backend local URL: `http://localhost:5000`
- Backend health endpoint: `http://localhost:5000/api/v1/health`
- Backend readiness endpoint: `http://localhost:5000/api/v1/ready`
- Public content API examples: [`docs/API-Examples.md`](docs/API-Examples.md) (`GET /settings`, `/pages/:key`, `/categories`, `/products`, `/products/:prefix/:slug`, `/posts`, `/posts/:slug`, `/team/:slug`)

Backend connects to MongoDB via Mongoose for both enquiries (`POST /api/v1/enquiries` with atomic pending `mailJob` and lease-based retry worker) and editable CMS content (`CONTENT_STORE_MODE=mongo` default for categories, products, posts, pages, settings, media metadata, redirects, and change history; idempotent `npm run cms:seed` imports JSON into MongoDB without overwriting staff edits). Legacy file-backed catalogue mode remains available only when `CONTENT_STORE_MODE=file` (or explicit fixture/store options in tests). Uploaded raster media is stored outside `frontend/public/media/` in gitignored `MEDIA_UPLOAD_DIR` (`backend/storage/media/uploads`) and served at `GET /media/uploads/:fileName` with `nosniff` and `CSP: default-src 'none'`. Local/dev/test mail uses the in-memory `capture` transport; production SMTP requires host-supplied credentials.

Frontend reads content server-side from the Express API via `CONTENT_SOURCE=api` (with `API_INTERNAL_URL` and `API_TIMEOUT_MS`), never falls back to fixtures on API errors, and excludes `fixture-adapter.js` from production builds. `frontend/next.config.mjs` `rewrites()` reads `API_INTERNAL_URL` at build/startup to proxy same-origin `POST /api/v1/enquiries/`, `/media/uploads/:fileName`, `/api/v1/admin/session`, and `/api/v1/admin/:path*` routes to Express.

Staff CMS access and structured editing are enabled under `/admin/` (`/admin/{categories,products,posts,pages,settings,media,enquiries,history}` plus session-protected `/admin/preview/...` routes; separate layout excluded from public navigation and search indexing). First and additional staff accounts are provisioned privately via `npm run admin:provision` with no default password; public registration does not exist. Production requires a strong `SESSION_SECRET` (`>= 32` chars) and `ADMIN_COOKIE_SECURE=true`.

## Environment Setup

Copy the example environment files before starting the apps locally (already configured for local API integration and ignored by Git):

```powershell
Copy-Item "D:\all c\Desktop\brixtonpower\frontend\.env.example" "D:\all c\Desktop\brixtonpower\frontend\.env.local"
Copy-Item "D:\all c\Desktop\brixtonpower\backend\.env.example" "D:\all c\Desktop\brixtonpower\backend\.env"
```

- `frontend/.env.local` defaults to `CONTENT_SOURCE=api`, `API_INTERNAL_URL=http://localhost:5000/api/v1`, `API_TIMEOUT_MS=5000`, `SITE_URL=http://localhost:3000`.
- For owner review of draft content locally, set `ALLOW_PREVIEW_CONTENT=true` in `backend/.env` (development only; strictly rejected in `NODE_ENV=production`). Production/public mode keeps `ALLOW_PREVIEW_CONTENT=false` and serves only approved published records from `backend/data/approved/catalogue.json`.
- If you change `API_INTERNAL_URL`, rebuild the frontend before running `next start` because `next.config.mjs` `rewrites()` is compiled during `next build`.

## Windows PowerShell Commands

### Verify Build Kit

```powershell
node "D:\all c\Desktop\Brixton-Build-Kit\BrixtonPower\verify.mjs"
```

### Install Dependencies

```powershell
Set-Location "D:\all c\Desktop\brixtonpower\frontend"; npm install
Set-Location "D:\all c\Desktop\brixtonpower\backend"; npm install
```

### Development Servers

Run each in its own terminal window:

```powershell
Set-Location "D:\all c\Desktop\brixtonpower\backend"; npm run dev
```

```powershell
Set-Location "D:\all c\Desktop\brixtonpower\frontend"; npm run dev
```

### Lint

```powershell
Set-Location "D:\all c\Desktop\brixtonpower\frontend"; npm run lint
Set-Location "D:\all c\Desktop\brixtonpower\backend"; npm run lint
```

### Test

```powershell
Set-Location "D:\all c\Desktop\brixtonpower\backend"; npm test
Set-Location "D:\all c\Desktop\brixtonpower\frontend"; npm test
```

### Catalogue Validation and Seed Importer (Backend)

```powershell
Set-Location "D:\all c\Desktop\brixtonpower\backend"; npm run validate:content
Set-Location "D:\all c\Desktop\brixtonpower\backend"; npm run seed:dry-run
Set-Location "D:\all c\Desktop\brixtonpower\backend"; npm run seed:preview
Set-Location "D:\all c\Desktop\brixtonpower\backend"; npm run cms:seed -- --dry-run
Set-Location "D:\all c\Desktop\brixtonpower\backend"; npm run cms:seed
Set-Location "D:\all c\Desktop\brixtonpower\backend"; npm run enquiries:failed
$env:ADMIN_BOOTSTRAP_PASSWORD = "<STRONG_UNIQUE_PASSWORD>"; Set-Location "D:\all c\Desktop\brixtonpower\backend"; npm run admin:provision -- --email admin@example.test --name "Primary Admin"; Remove-Item Env:ADMIN_BOOTSTRAP_PASSWORD
```

### Build

```powershell
Set-Location "D:\all c\Desktop\brixtonpower\frontend"; npm run build
```

## Staging & Launch Documentation

- [`docs/Staging-and-Launch-Runbook.md`](docs/Staging-and-Launch-Runbook.md) — Hosting topology, secret separation, install/build/start, health checks, same-origin routing, TLS, media host, sender verification, backups, restore rehearsal, monitoring, and rollback.
- [`docs/Launch-Checklist.md`](docs/Launch-Checklist.md) — Owner sign-off checklist for content approvals, final `147`-route URL mapping, and staging acceptance vs untested production steps.
