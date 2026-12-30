# Brixton Power — Staging and Launch Runbook

- **Status:** Draft awaiting owner hosting approval and staging authorization
- **Scope:** Next.js runtime (`frontend/`), persistent Express service (`backend/`), in-process enquiry mail worker, and managed MongoDB
- **Safety boundary:** Do not modify live production infrastructure, DNS, external mailboxes, or remote Git branches without explicit owner authorization.

---

## 1. Hosting Topology (4 Components)

| Component | Repository Path / Runtime | Role | Hosting Requirement |
|---|---|---|---|
| **Next.js runtime** | `frontend/` (Node.js `22` LTS, Next.js `16.5.3` App Router) | Public SSR/ISR site, canonical URLs, `sitemap.xml`, `robots.txt`, `/admin/` UI, and same-origin `rewrites()` proxy | Managed Node.js runtime or container (`next start`). Set `API_INTERNAL_URL` **before** `next build`. |
| **Persistent Express service** | `backend/` (Node.js `22` LTS, Express `^5.3.0`) | Public `/api/v1` reads, validated enquiry writes, `/admin/` APIs, CMS persistence, and `/media/uploads/:fileName` | **Always-on persistent process** (do **not** use free-tier sleeping instances; observed Render free-tier cold start `~42s` exceeds `MAX_API_TIMEOUT_MS = 30000` in `frontend/src/lib/content/constants.js`). |
| **Enquiry mail worker** | In-process inside `backend/src/server.js` (`startEnquiryMailWorker`) | Polls MongoDB for due `mailJob` records using atomic leases, exponential backoff capped at `300000ms`, and graceful drain on `SIGTERM`/`SIGINT` | Runs automatically with the Express service. No separate cron/process is required while running a single persistent backend instance. |
| **Managed database** | MongoDB `7+` replica set (TLS via `mongodb+srv://`) | Single editable source of truth for CMS content (`CONTENT_STORE_MODE=mongo`), redirects, revisions, admin users/sessions, enquiries, and mail jobs | Owner-approved managed MongoDB (e.g., Atlas M10+ or equivalent) with separate staging and production databases, least-privilege DB user, automated backups/PITR, and IP allowlist or private networking. |

### Horizontal Scaling Note

- Multiple Express instances safely coordinate enquiry email delivery because `claimNextDueMailJob` uses atomic MongoDB leases (`MAIL_LEASE_MS`, `MAIL_MAX_ATTEMPTS`).
- Rate limiters (`ENQUIRY_RATE_LIMIT_*`, `ADMIN_LOGIN_RATE_LIMIT_*`) are currently **in-memory per process**. If scaling beyond `1` Express instance, move rate-limit counters to a shared store (e.g., Redis) before launch.
- Because `MEDIA_UPLOAD_DIR` stores uploaded raster files on local disk, multi-instance deployments require either a shared persistent volume (NFS/EFS) or object storage adapter before scaling above `1` backend instance.

---

## 2. Environment Separation & Secret Management

Keep **staging** and **production** credentials completely separate (separate databases, separate `SESSION_SECRET`, separate SMTP credentials/mailboxes, separate upload volumes). Exchange secrets exclusively through the host secret manager or the team password manager — never commit `.env` files, paste secrets into chat/tickets, or share them in screenshots.

> **Immediate security action required before launch:** A MongoDB Atlas database user password appeared in earlier screenshots recorded in `artifacts/qa.md`. Rotate that database user password before staging or production cutover.

### Production-Mode Guards Enforced by `backend/src/config/env.js`

When `NODE_ENV=production` (used for **both** staging and production), `getEnv()` fails startup if any of these conditions hold:

- `ALLOW_PREVIEW_CONTENT=true` (rejected; must be `false`)
- `MAIL_MODE=capture` (rejected; must be `smtp`)
- `ADMIN_COOKIE_SECURE=false` (rejected; must be `true`)
- `SESSION_SECRET` missing, `< 32` characters, contains control chars/newlines, starts with a weak prefix (`test`, `dev`, `example`, `changeme`, `placeholder`, `secret`, `password`, `brixton`), or contains `example.test`, `changeme`, `dev-only`, `test-secret`
- `MAIL_FROM` or `ENQUIRY_TO` missing, invalid, or using `@example.test` / `@example.com`
- `MONGODB_URI` missing, missing database name path segment, or targeting a database name matching `(?:^|_|-)(?:dev|test|preview)(?:$|_|-)` (use e.g. `brixton_staging` and `brixton_prod`)
- `APP_ORIGIN` missing or not a bare `http://` or `https://` origin (no trailing slash, path, query, credentials, or fragment)
- `CATALOGUE_FILE` referencing `preview`, `fixtures`, or `fixture` path segments

### Frontend Environment Variables (`frontend/`)

| Variable | Staging Value (Template) | Production Value (Template) | Notes |
|---|---|---|---|
| `CONTENT_SOURCE` | `api` | `api` | `fixture` is forbidden outside dev/preview. |
| `API_INTERNAL_URL` | `https://api-staging.<domain>/api/v1` | `https://api.<domain>/api/v1` | **Must include `/api/v1`**. Compiled into `next.config.mjs` `rewrites()` at **build time** — rebuild after changing. |
| `API_TIMEOUT_MS` | `5000`–`10000` | `5000`–`10000` | Hard-clamped by `MIN_API_TIMEOUT_MS = 100` and `MAX_API_TIMEOUT_MS = 30000` in `constants.js`. |
| `SITE_URL` | `https://staging.<domain>` | `https://<production-domain>` | Used for `metadataBase`, canonicals, `robots.txt`, and `sitemap.xml`. |
| `NEXT_PUBLIC_HOME_HEADER_MODE` | *(optional: `minimal` or `full`)* | *(owner-confirmed)* | Optional override for homepage header mode; verify owner preference before launch. |

### Backend Environment Variables (`backend/`)

| Variable | Staging Value (Template) | Production Value (Template) | Notes |
|---|---|---|---|
| `NODE_ENV` | `production` | `production` | Enforces all fail-closed security guards in `env.js`. |
| `PORT` | `5000` (or host `$PORT`) | `5000` (or host `$PORT`) | Internal listener port. |
| `APP_ORIGIN` | `https://staging.<domain>` | `https://<production-domain>` | Bare origin for CSRF / `Origin` checks. |
| `MONGODB_URI` | `mongodb+srv://<staging-user>:<secret>@<cluster>/brixton_staging?retryWrites=true&w=majority` | `mongodb+srv://<prod-user>:<secret>@<cluster>/brixton_prod?retryWrites=true&w=majority` | Separate cluster or isolated DB + distinct least-privilege users. Never use `dev`, `test`, or `preview` in DB name. |
| `DB_CONNECT_TIMEOUT_MS` | `5000` | `5000` | Range `100..60000`. |
| `SHUTDOWN_TIMEOUT_MS` | `10000` | `10000` | Graceful HTTP + worker + DB drain deadline (`100..60000`). |
| `CONTENT_STORE_MODE` | `mongo` | `mongo` | Single editable source of truth for CMS content. |
| `ALLOW_PREVIEW_CONTENT` | `false` | `false` | Strictly forbidden when `NODE_ENV=production`. |
| `CATALOGUE_FILE` | *(leave blank)* | *(leave blank)* | Used only for legacy `file` store or `cms:seed`. |
| `MEDIA_UPLOAD_DIR` | `/var/lib/brixton-staging/media/uploads` | `/var/lib/brixton/media/uploads` | **Persistent disk/volume** outside `frontend/public/media/`. |
| `MEDIA_UPLOAD_MAX_BYTES` | `5242880` | `5242880` | `5 MB` default (range `10240..10485760`). |
| `MAIL_MODE` | `smtp` | `smtp` | `capture` is rejected in `NODE_ENV=production`. |
| `SMTP_HOST` | `<staging-smtp-host>` | `<prod-smtp-host>` | Use Mailtrap/provider sandbox or verified relay on staging. |
| `SMTP_PORT` | `587` or `465` | `587` or `465` | `465` enables implicit TLS (`secure: true`); `587` uses STARTTLS. |
| `SMTP_USER` | `<staging-smtp-user>` | `<prod-smtp-user>` | Secret manager. |
| `SMTP_PASS` | `<staging-smtp-pass>` | `<prod-smtp-pass>` | Secret manager. |
| `MAIL_FROM` | `<verified-staging-sender@domain>` | `<verified-prod-sender@domain>` | Must match SPF/DKIM-verified sender domain. |
| `ENQUIRY_TO` | `<designated-test-mailbox@domain>` | `<owner-sales-inbox@domain>` | Fixed recipient; visitors can only set `Reply-To`. |
| `MAIL_MAX_ATTEMPTS` | `5` | `5` | Range `1..20`. |
| `MAIL_LEASE_MS` | `30000` | `30000` | Lease duration preventing duplicate sends across restarts/instances. |
| `MAIL_RETRY_BASE_MS` | `5000` | `5000` | Exponential backoff base, capped at `300000ms` (`5m`). |
| `MAIL_WORKER_INTERVAL_MS` | `5000` | `5000` | Polling interval in ms (`250..300000`). |
| `SESSION_SECRET` | `<unique-64-hex-staging-secret>` | `<unique-64-hex-prod-secret>` | Generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Never reuse across environments. |
| `ADMIN_COOKIE_SECURE` | `true` | `true` | Enforces `Secure` flag (`HttpOnly; Secure; SameSite=Strict; Path=/`). |
| `ADMIN_SESSION_TTL_MS` | `28800000` | `28800000` | `8h` absolute session lifetime. |
| `ADMIN_SESSION_IDLE_TTL_MS` | `3600000` | `3600000` | `1h` idle timeout. |
| `JSON_BODY_LIMIT` | `100kb` | `100kb` | General API limit (`<= 1mb`). |
| `ENQUIRY_BODY_LIMIT` | `16kb` | `16kb` | Public enquiry endpoint limit (`<= 64kb`). |
| `ENQUIRY_RATE_LIMIT_WINDOW_MS` | `900000` | `900000` | `15m` window. |
| `ENQUIRY_RATE_LIMIT_MAX` | `10` | `10` | Per-IP limit per window (in-memory per instance). |
| `ADMIN_LOGIN_RATE_LIMIT_WINDOW_MS` | `900000` | `900000` | `15m` window. |
| `ADMIN_LOGIN_RATE_LIMIT_MAX` | `5` | `5` | Per-IP/email failed login limit. |

### Private Staff Account Provisioning

No public signup route exists. Provision initial and additional admin accounts privately over a secured shell connected to the target environment's `MONGODB_URI`:

```bash
# Linux / container shell (password never passed via CLI flags)
read -s ADMIN_BOOTSTRAP_PASSWORD && export ADMIN_BOOTSTRAP_PASSWORD
cd backend && npm run admin:provision -- --email "<staff-email>" --name "<Full Name>" --role admin
unset ADMIN_BOOTSTRAP_PASSWORD
```

```powershell
# Windows PowerShell
$secure = Read-Host -AsSecureString "Admin password"
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
  $env:ADMIN_BOOTSTRAP_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
  Set-Location backend
  npm run admin:provision -- --email "<staff-email>" --name "<Full Name>" --role admin
} finally {
  Remove-Item Env:ADMIN_BOOTSTRAP_PASSWORD -ErrorAction SilentlyContinue
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
}
```

Use `--allow-additional` only when intentionally adding a second user, and `--deactivate <email>` to disable an account and immediately revoke all active sessions.

---

## 3. Install, Build, Start & Graceful Shutdown

### Backend (`backend/`)

```bash
cd backend
npm ci --omit=dev
npm run lint
npm run validate:content
# Optional one-time idempotent CMS seed (never overwrites existing staff edits):
npm run cms:seed -- --dry-run
npm run cms:seed
# Persistent start (managed by systemd / container entrypoint / host supervisor):
npm start
```

- `npm start` executes `node --env-file-if-exists=.env src/server.js`, which validates env vars, connects to MongoDB, initializes CMS + enquiry repositories, starts `startEnquiryMailWorker`, and binds `PORT`.
- **Graceful shutdown:** Sending `SIGTERM` or `SIGINT` stops accepting new HTTP connections, drains active requests up to `SHUTDOWN_TIMEOUT_MS` (`10000ms`), waits for any in-flight mail worker batch to finish, closes the Nodemailer transport, and disconnects MongoDB cleanly.

### Frontend (`frontend/`)

```bash
cd frontend
npm ci
# Ensure CONTENT_SOURCE=api, API_INTERNAL_URL (including /api/v1), and SITE_URL are set BEFORE build!
npm run lint
npm run build
# Record generated build identifier for rollback tracking:
cat .next/BUILD_ID
# Start production server:
npm start
```

> **Critical build-time coupling:** `frontend/next.config.mjs` evaluates `process.env.API_INTERNAL_URL` inside `rewrites()` during `next build`. Changing `API_INTERNAL_URL` after build requires rebuilding `frontend/` so browser-facing `/api/v1/*` and `/media/uploads/*` proxies point to the new backend origin.

---

## 4. Health & Readiness Checks

Configure hosting probes against these unauthenticated endpoints:

| Service | Endpoint | Expected HTTP | Purpose |
|---|---|---|---|
| Backend liveness | `GET /api/v1/health` | `200` (`data.status === "ok"`) | Confirms Express event loop is alive (does not hit DB). |
| Backend readiness | `GET /api/v1/ready` | `200` (`data.status === "ready"`) or `503` | Verifies MongoDB ping and catalogue store readiness. **Use this for load-balancer / deploy gating.** |
| Frontend root | `GET /` | `200` | Confirms SSR runtime reaches Express and renders HTML. |
| Frontend SEO probe | `GET /robots.txt` | `200` | Confirms dynamic metadata route and `SITE_URL` config (`Sitemap: <SITE_URL>/sitemap.xml`). |

---

## 5. Same-Origin Routing & Reverse Proxy

Browser traffic hits **only** the Next.js origin. Server components fetch Express directly via `API_INTERNAL_URL`. Browser mutations and uploaded images stay same-origin via `frontend/next.config.mjs` `rewrites()`:

- `/media/uploads/:fileName{/}` -> `<backendOrigin>/media/uploads/:fileName`
- `/api/v1/enquiries{/}` -> `<API_INTERNAL_URL>/enquiries`
- `/api/v1/admin/session{/}` -> `<API_INTERNAL_URL>/admin/session`
- `/api/v1/admin/:path*{/}` -> `<API_INTERNAL_URL>/admin/:path*`

Keep `trailingSlash: true` consistent across Next.js and any edge proxy. Do **not** proxy arbitrary backend paths or expose MongoDB ports publicly.

### Reference Nginx Reverse Proxy (Self-Hosted / VPS Option)

```nginx
server {
  listen 443 ssl http2;
  server_name staging.<domain>;

  ssl_certificate     /etc/letsencrypt/live/staging.<domain>/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/staging.<domain>/privkey.pem;

  add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
  add_header X-Content-Type-Options "nosniff" always;
  add_header Referrer-Policy "strict-origin-when-cross-origin" always;

  client_max_body_size 6m;

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Origin $http_origin;
    proxy_read_timeout 30s;
  }
}
```

For staging, restrict access at the edge with HTTP Basic Auth or IP allowlisting and add `add_header X-Robots-Tag "noindex, nofollow, noarchive" always;` so search engines never index staging.

---

## 6. TLS & Security Controls

- Terminate HTTPS at the edge/load balancer with automatic certificate renewal (Let's Encrypt / managed TLS) and redirect HTTP (`80`) -> HTTPS (`443`).
- Enable HSTS (`max-age=31536000; includeSubDomains`) only after confirming all subdomains serve valid HTTPS.
- Keep `ADMIN_COOKIE_SECURE=true`; cookies are issued with `HttpOnly; Secure; SameSite=Strict; Path=/`. (Plain `http://` staging will fail admin login persistence because browsers refuse `Secure` cookies over non-HTTPS origins other than `localhost`.)
- Admin endpoints and `/admin/*` emit `Cache-Control: no-store` and `X-Robots-Tag: noindex, nofollow, noarchive`.
- MongoDB connections must use TLS (`mongodb+srv://` or `tls=true`).
- SMTP must use SMTPS (`465`, implicit TLS) or STARTTLS (`587`).
- Never send stack traces to clients (enforced by `backend/src/middleware/errors.js`).

---

## 7. Media Host & Persistent Upload Storage

- **Curated static media (`49` files):** Located under `frontend/public/media/{brand,home,products,industries,blog,about}`. Deployed automatically with the Next.js build.
- **Staff CMS uploads:** Stored **outside** `frontend/public/media/` at `MEDIA_UPLOAD_DIR` (default `backend/storage/media/uploads`, gitignored).
  - Mount a **persistent volume** at `MEDIA_UPLOAD_DIR` on the backend host; ephemeral container filesystems lose uploads on every redeploy.
  - Only validated raw raster bytes (`webp`, `png`, `jpg`; max `5 MB`, `32..6000px`, `<= 25M` pixels; zero SVG/HTML/XML) are accepted.
  - Served by Express at `GET /media/uploads/:fileName` with `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'`, and `Cache-Control: public, max-age=31536000, immutable`.
  - Proxied same-origin by Next.js `rewrites()` and rendered unoptimized via `CmsImage`.

---

## 8. Sender Verification & Email Deliverability

Before switching `MAIL_MODE=smtp` on staging or production with a real domain:

1. Obtain owner DNS access for the sending domain.
2. Configure **SPF** (`TXT` record authorizing the SMTP provider/relay).
3. Configure **DKIM** (`CNAME`/`TXT` selector records generated by the SMTP provider).
4. Configure **DMARC** (`_dmarc.<domain>` `TXT`, starting with `v=DMARC1; p=none; rua=mailto:<dmarc-reports@domain>` and tightening to `p=quarantine`/`p=reject` after verification).
5. Verify `MAIL_FROM` in the SMTP provider dashboard and confirm `ENQUIRY_TO` points to the **designated test mailbox** on staging and the **owner-controlled business inbox** on production.
6. Confirm visitor email addresses are placed in `Reply-To` only (never `From` or `To`).
7. Verify permanent-failure inspection via CLI:
   ```bash
   cd backend && npm run enquiries:failed
   ```
   Remember: message bodies are never written to application logs.

---

## 9. Backups & Restore Rehearsal

### Automated Backups (Managed MongoDB + Media Volume)

- **MongoDB:** Enable daily automated snapshots plus continuous Point-in-Time Recovery (PITR) on the managed replica set (minimum 7–30 day retention per owner policy).
- **Uploaded media volume:** Schedule daily snapshots or encrypted tarball backups of `MEDIA_UPLOAD_DIR` to separate object storage.
- **Pre-release backup (mandatory before every schema change or production launch):**
  ```bash
  STAMP=$(date -u +"%Y%m%dT%H%M%SZ")
  mongodump --uri="$MONGODB_URI" --archive="brixton-prod-${STAMP}.archive.gz" --gzip
  tar -czf "brixton-media-${STAMP}.tar.gz" -C "$(dirname "$MEDIA_UPLOAD_DIR")" "$(basename "$MEDIA_UPLOAD_DIR")"
  ```

### Database & Media Restore Rehearsal Procedure

Always rehearse restores into an **isolated database name** (`brixton_restore_check`) first — never overwrite live `brixton_prod` during a drill.

```bash
# 1. Restore archive into isolated verification database
mongorestore \
  --uri="$RESTORE_MONGODB_URI" \
  --archive="brixton-prod-${STAMP}.archive.gz" \
  --gzip \
  --nsFrom="brixton_prod.*" \
  --nsTo="brixton_restore_check.*" \
  --drop

# 2. Verify document counts match source snapshot (example collections)
mongosh "$RESTORE_MONGODB_URI" --eval '
  const d = db.getSiblingDB("brixton_restore_check");
  d.getCollectionNames().sort().forEach(c => print(c, d.getCollection(c).countDocuments()));
'

# 3. Verify uploaded media archive integrity & restore to isolated directory
mkdir -p "/tmp/media-restore-${STAMP}"
tar -tzf "brixton-media-${STAMP}.tar.gz" | head -n 20
tar -xzf "brixton-media-${STAMP}.tar.gz" -C "/tmp/media-restore-${STAMP}"

# 4. Drop temporary verification database after recording evidence
mongosh "$RESTORE_MONGODB_URI" --eval 'db.getSiblingDB("brixton_restore_check").dropDatabase()'
```

Record timestamp, archive filename, collection counts before/after, and duration in the release log.

---

## 10. Monitoring & Alerting

| Signal | Source | Recommended Threshold / Alert |
|---|---|---|
| Backend readiness | External uptime monitor -> `GET /api/v1/ready` every `60s` | Alert on `!= 200` for `2` consecutive checks (`2 min`). |
| Frontend availability | External uptime monitor -> `GET /` every `60s` | Alert on `!= 200` or TTFB `> 3s`. |
| API errors (`5xx` / `503`) | Host / reverse-proxy logs | Alert on `5xx > 1%` over `5 min`. |
| Rate limiting (`429`) | Backend logs | Alert on sustained spikes targeting `/api/v1/enquiries` or `/api/v1/admin/session`. |
| Admin auth failures (`401`/`403`) | Backend logs | Alert on repeated failures indicating brute force or misconfigured `APP_ORIGIN` / `ADMIN_COOKIE_SECURE`. |
| Permanent mail failures | Backend log string `"Enquiry mail permanently failed"` + periodic `npm run enquiries:failed` | Alert immediately (`>= 1` occurrence); inspect redacted `lastError` and retry state in MongoDB. |
| API timeout proximity | Frontend SSR logs (`API_TIMEOUT`) | Alert if p95 latency approaches `API_TIMEOUT_MS`. |
| Disk usage on `MEDIA_UPLOAD_DIR` | Host volume metrics | Alert at `> 75%` capacity. |
| TLS certificate expiry | External cert monitor | Alert at `< 21` days remaining. |

Never emit enquiry message bodies, passwords, `MONGODB_URI` credentials, session tokens, or SMTP passwords into logs or alert payloads.

---

## 11. Preserving Current Site & Routes Until Staging Acceptance

1. Keep the existing live website, DNS records, and routes **completely untouched** while provisioning and testing `staging.<domain>`.
2. Protect `staging.<domain>` from public indexing (`X-Robots-Tag: noindex, nofollow, noarchive` + Basic Auth or IP allowlist).
3. Complete the full staging acceptance checks below **before** requesting owner cutover authorization:
   - Page loads (`200`) across all approved core, category, pagination, product, and article routes
   - Category filter state (`/products/?category=<slug>` and `/product-category/<slug>/`) + reload persistence
   - One live enquiry submission to the **designated test mailbox** (verify UI receipt, MongoDB document, `mailJob.state === "sent"`, `providerMessageId`, and real inbox headers `From`, `To`, `Reply-To`)
   - Database persistence across backend restart + isolated backup/restore drill
   - Verified `308` redirects (`/about/` -> `/aboutus/`, `/blog/` -> `/blogs/`, plus any owner-approved additions)
   - `GET /sitemap.xml` (approved/published public URLs only, `0` `/admin/` or `/api/` entries) and `GET /robots.txt`
   - Verified `404` responses on retired and unapproved routes
   - Admin login/CSRF/logout + `Secure` cookie verification over HTTPS
4. Execute DNS cutover **only** after explicit written owner approval and completion of [`docs/Launch-Checklist.md`](Launch-Checklist.md). Lower DNS TTL (`300s`) `24–48h` before cutover to keep rollback fast.

---

## 12. Rollback Plan

### Rollback Triggers (Execute Immediately If Any Occur)

- `GET /api/v1/ready` returns `503` for `> 2` consecutive minutes after cutover.
- Elevated `5xx` rate (`> 1%` over `5 min`) or `API_TIMEOUT` storm on public pages.
- Public enquiry submission fails to persist to MongoDB or returns unexpected errors.
- Redirect loop, wrong canonical domain (`localhost` or `staging.` leaking into production), or unintended `308` to `/`.
- Draft/unapproved catalogue records, `/admin/` links, or secrets exposed publicly.
- Critical visual or navigation failure on desktop (`1440px`) or mobile (`390px`).

### Previous Build Identifier Record

Fill in this table before **every** staging deploy and production cutover:

| Environment | Current / Previous Release | Git Commit SHA | Frontend `.next/BUILD_ID` | Hosting Deploy ID (FE / BE) | Pre-Release DB Backup Archive | Timestamp (UTC) |
|---|---|---|---|---|---|---|
| Local baseline (Phase 18) | Phase 17 baseline / local clean rebuild | `3d45ad7` *(prior: `9a65bc5`, `87d3a89`)* | `4sNShxis3801K_PyhprmW` *(prior)* -> `61TDhJZnBduG5TgNyuKIo` *(clean default)*; `6PvQ3XESn_HlavUYLLZZX` *(rehearsal `:5180`)* | `N/A (local)` | `artifacts/phase-18/rehearsal-backup.json` *(local rehearsal only)* | `2026-12-30` |
| Staging | `<TBD>` | `<TBD>` | `<TBD>` | `<TBD / TBD>` | `<TBD>` | `<TBD>` |
| Production | `<TBD>` | `<TBD>` | `<TBD>` | `<TBD / TBD>` | `<TBD>` | `<TBD>` |

### Rollback Procedure

1. **Freeze further deploys and CMS edits** until cause is diagnosed.
2. **Revert Frontend & Backend deployments** to the recorded previous Git SHA / hosting deploy ID (remember: rollback frontend and backend together if API contracts changed, and verify `API_INTERNAL_URL` matches the backend origin).
3. **DNS / Edge fallback (if cutover itself failed):** Restore previous origin/DNS record pointing to the preserved legacy website (fast when TTL was lowered to `300s`).
4. **Verify health after rollback:**
   - `GET /api/v1/health` -> `200`
   - `GET /api/v1/ready` -> `200`
   - `GET /`, `GET /products/`, `GET /contactus/` -> `200`
   - Confirm redirects and `sitemap.xml` match previous known-good state.
5. **Database restore (only if data corruption or destructive migration occurred):**
   - Stop Express writes (scale to `0` or enable maintenance mode).
   - Take a forensic dump of the corrupted DB first (`mongodump` with timestamp).
   - Restore the pre-release backup archive into the target DB using `mongorestore --uri="$MONGODB_URI" --archive="brixton-prod-${PREV_STAMP}.archive.gz" --gzip --drop`.
   - Restore `MEDIA_UPLOAD_DIR` from the matching tarball if uploads were affected.
   - Restart Express and confirm `GET /api/v1/ready` -> `200`, record counts match, and pending enquiries remain intact.
6. **Post-incident review:** Log root cause, impacted window, whether any enquiries arrived during rollback (check `npm run enquiries:failed`), and re-test on staging before attempting release again.
