# Local Development Setup

This guide gets a new developer from a clean checkout to a running backend + storefront, with every custom integration (Colete Online, SMTP, Google OAuth, Meilisearch) at least stubbed. It documents **variable names and purpose only — never real values or secrets**.

## 1. Prerequisites

| Tool | Version / note |
|---|---|
| Node.js | `>=20` (enforced in `backend/package.json` `engines`) |
| pnpm | 10 |
| PostgreSQL | any recent version reachable via `DATABASE_URL` |
| Redis | optional for local dev (falls back to in-memory event bus/cache/workflow engine), **required in production** — see `backend/.env.template` comment: without it, workflows like invoice generation, email sending and AWB creation are lost on restart |
| Docker Desktop | used for the optional local infra in `docker-compose.yml` (nginx reverse proxy + Meilisearch) — not required to run backend/storefront themselves, which run directly on the host via `pnpm dev` |

## 2. Install

There is **no root `package.json`** — backend and storefront are two independent pnpm projects:

```bash
cd backend && pnpm install
cd ../storefront && pnpm install
```

## 3. Environment variables

Copy `backend/.env.template` to `backend/.env` and fill it in. The template is already annotated in-repo with purpose and examples for every variable; the tables below summarize it.

### 3.1 Required — backend refuses to boot without these

Enforced by `backend/src/lib/assert-env.ts`, run from `medusa-config.ts` before the server, migrations, or tests start:

| Var | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string |
| `JWT_SECRET` | Signs admin/customer auth JWTs |
| `COOKIE_SECRET` | Signs session cookies |
| `STORE_CORS` | Allowed origins for the storefront-facing API |
| `ADMIN_CORS` | Allowed origins for the Admin dashboard |
| `AUTH_CORS` | Allowed origins for auth callbacks (must include the storefront origin — needed for the Google OAuth callback) |

Extra rules enforced at boot, not just presence:
- `JWT_SECRET` and `COOKIE_SECRET` must each be **≥32 characters** (64+ recommended) and **not** a known demo value (`supersecret`, `changeme`, `password`, `__generate_me__`, etc.) — the process throws and refuses to start otherwise.
- `JWT_SECRET` and `COOKIE_SECRET` must be **different from each other**.
- In production, `STORE_CORS`/`ADMIN_CORS`/`AUTH_CORS` containing `localhost`/`127.0.0.1`/`docs.medusajs.com` only logs a warning today (hard-fail is a planned follow-up per the code comment).

Generate a real secret with:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
```

### 3.2 Core (not fail-fast, but needed for a working dev setup)

| Var | Purpose |
|---|---|
| `BACKEND_URL` | Public backend URL (`http://localhost:9000` in dev) |
| `REDIS_URL` | Enables Redis-backed event bus/cache/workflow engine; omit for in-memory dev fallback |
| `STOREFRONT_URL` | Used to build links in outgoing emails (password reset, account verification) |
| `STORAGE_DRIVER` | `local` (default) or `s3` — selects the file storage provider |
| `LOCAL_UPLOAD_DIR` | Absolute path for uploads when `STORAGE_DRIVER=local`; without it, uploads default to `<cwd>/uploads`, which differs between `pnpm dev` and a built `pnpm start` — the template recommends pointing it at `backend/static` since Medusa's dev-server watcher already ignores that folder name (any other name triggers a full dev-server restart on every upload) |

### 3.3 File storage — S3 (only if `STORAGE_DRIVER=s3`)

`S3_FILE_URL`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_REGION`, `S3_BUCKET`, `S3_ENDPOINT`, `S3_FORCE_PATH_STYLE`, `S3_ACL` — Railway Buckets are private, so `S3_FILE_URL` must point at the read-only proxy's public URL, not the bucket directly (see root `README.md`).

### 3.4 Google OAuth (customer login only)

| Var | Purpose |
|---|---|
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Only activates the provider when **both** are set; without them, auth stays on email/password |
| `GOOGLE_CALLBACK_URL` | Must exactly match the "Authorized redirect URI" configured in Google Cloud Console. Dev default in the template: `http://localhost:8000/ro/auth/google/callback` (note the `/ro/` country-code prefix — see `docs/architecture.md` on storefront routing) |

### 3.5 SMTP (email code verification + password reset)

`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `SMTP_FROM_NAME` — without all of these, both the registration verification-code flow and password reset **fail silently**. The template documents two known-working presets: Gmail (`smtp.gmail.com:587`, `SMTP_SECURE=false`, requires a Google App Password with 2FA enabled) and Brevo relay for production (`smtp-relay.brevo.com:587`). Note `587` is STARTTLS, not implicit TLS — keep `SMTP_SECURE=false` for it.

### 3.6 Colete Online (courier fulfillment)

`COLETE_ONLINE_CLIENT_ID`, `COLETE_ONLINE_CLIENT_SECRET`, `COLETE_ONLINE_ENV` (`staging` in the current project phase — see `roadmap.md`), plus fixed sender-address vars used on every AWB: `COLETE_ONLINE_SENDER_NAME`, `_PHONE`, `_COMPANY`, `_EMAIL`, `_COUNTY`, `_CITY`, `_STREET`, `_NUMBER`, `_POSTAL_CODE`. See `docs/fulfillment-colete-online.md` for the full integration.

### 3.7 Invoicing (`invoice` module)

`INVOICE_NUMBER_FORMAT` (supports `{series}`, `{year}`, `{seq}` or `{seq:N}` for zero-padding), `INVOICE_PRICES_INCLUDE_VAT`, `INVOICE_ISSUER_NAME`, `_CUI`, `_REG_COM`, `_ADDRESS`, `_JUDET_CODE` (SAGA export mnemonic, e.g. `IS` for Iași — not the county name), `_LOCALITATE`, `_IBAN`, `_BANK`, `_PHONE`, `_EMAIL`, `INVOICE_SERIES`, `INVOICE_VAT_RATE`, `INVOICE_PAYMENT_METHOD_LABEL`, `INVOICE_FILE_DIR`. See `docs/invoicing.md`.

### 3.8 Meilisearch (product search)

`MEILISEARCH_HOST`, `MEILISEARCH_API_KEY`, `MEILISEARCH_PRODUCT_INDEX` — the `search` module registers **only** when host + key are both set; otherwise the storefront falls back to Postgres `q` search (no typo-tolerance, diacritic-sensitive). `MEILISEARCH_API_KEY` should match `MEILI_MASTER_KEY` from the root `.env` used by `docker-compose.yml`.

### 3.9 Storefront (`storefront/.env` or equivalent)

| Var | Purpose |
|---|---|
| `NEXT_PUBLIC_MEDUSA_BACKEND_URL` | Backend base URL the storefront (and its Edge middleware) talks to |
| `NEXT_PUBLIC_DEFAULT_REGION` | Fallback region when no country prefix/header is present |
| `NEXT_PUBLIC_MEDIA_HOSTNAME` | Where product images are loaded from (paired with the backend's S3 bucket proxy); legacy deployments may instead set `NEXT_PUBLIC_MINIO_ENDPOINT` |

## 4. Database setup

```bash
cd backend
pnpm medusa db:migrate          # also aliased as `pnpm seed`
pnpm medusa user -e admin@test.com -p supersecret   # create an admin user for /app
```

## 5. Running locally

Two terminals, both from a filled-in `.env`:

```bash
cd backend && pnpm dev          # medusa develop — http://localhost:9000 (API + Admin at /app)
cd storefront && pnpm dev       # await-backend, then launch-storefront dev — http://localhost:8000
```

The storefront's `dev` script runs `await-backend` first (from the shared `medusajs-launch-utils` package) and blocks until the backend responds — start the backend first, or just accept the short wait.

Optional local infra via `docker-compose.yml` (nginx reverse proxy on `127.0.0.1:80` + Meilisearch): `pnpm nginx:up`, `pnpm meili:up` (see comments at the top of `docker-compose.yml` for the full command list and the `/etc/hosts` entries needed for `www.localhost` / `panel.localhost`). Redis is **not** in `docker-compose.yml` — it's run as a separate standalone container so its data volume is never touched by nginx/Meilisearch restarts (see `comenzi.md`: `docker run -d --name medusa-redis -p 127.0.0.1:6379:6379 redis:7-alpine redis-server --requirepass "<password>"`).

## 6. Testing external integrations in dev

- **Colete Online** — set `COLETE_ONLINE_ENV=staging` (the current project phase uses staging exclusively, per `roadmap.md`) with sandbox credentials from Colete Online. Status updates are **polled**, not pushed via webhook: a scheduled job, `backend/src/jobs/sync-colete-online-order-status.ts`, periodically syncs AWB status — so no ngrok/webhook tunneling is needed for this integration, unlike a typical webhook-based provider.
- **SMTP** — point `SMTP_HOST`/`SMTP_PORT` at a local catch-all like Mailhog or Mailtrap instead of a real provider, so verification/reset emails don't actually send during development. *(Recommendation, not something already configured in the repo.)*
- **Google OAuth** — register a Web OAuth Client in Google Cloud Console and set its "Authorized redirect URI" to exactly `GOOGLE_CALLBACK_URL` (e.g. `http://localhost:8000/ro/auth/google/callback`).
- **Meilisearch** — optional; omit `MEILISEARCH_HOST`/`MEILISEARCH_API_KEY` to use the Postgres fallback. To test it locally, run `pnpm meili:up` (docker-compose) and, after first configuration, run the one-time reindex: `pnpm medusa exec ./src/scripts/reindex-search.ts`.

## 7. Running tests

From `backend/`, three separate jest suites selected by `TEST_TYPE`, all run in-band:

```bash
pnpm test:integration:http      # integration-tests/http/**/*.spec.ts — full HTTP API tests
pnpm test:integration:modules   # src/modules/*/__tests__/**/*.[jt]s — module-level tests
pnpm test:unit                  # src/**/__tests__/**/*.unit.spec.[jt]s — unit tests
```

Integration tests boot a real Medusa instance (via `@medusajs/test-utils`) against `backend/.env.test` — expect them to be slow. To run a single file:

```bash
TEST_TYPE=integration:http NODE_OPTIONS=--experimental-vm-modules pnpm jest integration-tests/http/quotes/quotes.spec.ts --runInBand
```

## 8. Project-internal process docs

This repo keeps its own change-tracking process, in Romanian, separate from this `docs/` folder:

- `documentatie/` — change history, one file per §-group (index: `documentatie/README.md`)
- `securitate/` — the security plan (index: `securitate/README.md`)
- `rollback/` — revert instructions + file backups per change (index: `rollback/README.md`)
- `tasks/` — backlog, one file per task (index: `tasks/README.md`)
- `testare.md` — functional + security test instructions

`CLAUDE.md` at the repo root requires any non-trivial code change to be followed by an entry in both `documentatie/` and `rollback/` — worth knowing before your first PR here.
