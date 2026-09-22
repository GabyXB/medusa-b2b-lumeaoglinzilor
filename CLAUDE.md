# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# Rules
- Before fixing a bug or making a code change, first explain what you found 
  and what you plan to change. Wait for my confirmation before editing files.
- Never modify more than one file without outlining the changes first.
- Before orienting yourself in the codebase, check `project_map/` (start with
  `project_map/00-index.md`, then the relevant group file) instead of
  re-discovering structure from scratch. Update the relevant group file when
  a change moves/adds/removes something it describes.
- Any non-trivial code change must be followed by a `documentatie/` entry
  (append to the right §-group file per `documentatie/README.md`, or start a
  new one if the latest is full) — created before the task is considered
  done, not as an afterthought.
- There is no `rollback/` folder anymore (deleted 2026-09-22, along with the
  backup-before-editing convention — see `documentatie/39-curatare-inainte-de-predare.md`
  and `de-sters-inainte-de-predare.md`). Don't create backups before editing
  and don't reference `rollback/` for new work; historical `documentatie/`
  entries mentioning `rollback/<path>` are dead links, kept as-is (historical
  record, not rewritten).

# Project docs (RO)

- `documentatie/` — istoricul modificărilor, un fișier per grup de secțiuni (~100–160 linii).
  Cuprins + maparea `§N → fișier`: `documentatie/README.md`. Modificările noi merg aici.
- `securitate/` — planul de securitate (task 07), split pe secțiuni. Cuprins: `securitate/README.md`.
- `tasks/` — backlog, un fișier per task, `tasks/README.md` = index.
- `testare.md` — instrucțiuni de testare (funcțional + securitate).

## Repository structure

This is a Railway-ready distribution of the Medusa B2B Starter: two independent services in one repo, each with its own `package.json`, lockfile, and Node process.

- `backend/` — Medusa 2.17.2 server + Admin dashboard
- `storefront/` — Next.js 15.5 storefront

There is no root `package.json`; all commands are run from inside `backend/` or `storefront/`. Both use pnpm 10.

## Commands

### Backend (`cd backend`)

```bash
pnpm install
pnpm medusa db:migrate      # run migrations (also aliased as `pnpm seed`)
pnpm medusa user -e admin@test.com -p supersecret   # create an admin user
pnpm dev                    # medusa develop, http://localhost:9000 (server + Admin)
pnpm build                  # medusa build, then src/scripts/postBuild.js
pnpm start                  # init-backend (migrations/setup), then starts .medusa/server
```

Tests (jest, run in-band, three distinct suites selected by `TEST_TYPE`):

```bash
pnpm test:integration:http      # integration-tests/http/**/*.spec.ts — full HTTP API tests
pnpm test:integration:modules   # src/modules/*/__tests__/**/*.[jt]s — module-level tests
pnpm test:unit                  # src/**/__tests__/**/*.unit.spec.[jt]s — unit tests
```

To run a single test file, pass it directly, e.g.:
```bash
TEST_TYPE=integration:http NODE_OPTIONS=--experimental-vm-modules pnpm jest integration-tests/http/quotes/quotes.spec.ts --runInBand
```
Integration tests boot a real Medusa instance (via `@medusajs/test-utils`) against `backend/.env.test`; expect them to be slow.

### Storefront (`cd storefront`)

```bash
pnpm install
pnpm dev      # await-backend, then launch-storefront dev — http://localhost:8000
pnpm build    # await-backend, then launch-storefront build
pnpm start    # launch-storefront start
pnpm lint     # next lint
```

`await-backend` and `launch-storefront` come from `medusajs-launch-utils` (shared with the backend's `init-backend`) — Railway-oriented wrappers that wait for the backend/DB to be ready and handle first-boot setup before delegating to the normal Next/Medusa commands.

## Architecture

### Backend: custom modules and their wiring

The B2B functionality is three custom Medusa modules registered in `medusa-config.ts`, each following the standard Medusa module shape (`service.ts` + `index.ts` + `models/` + `migrations/`):

- `src/modules/company` — companies, employees, spending limits
- `src/modules/quote` — quote management / order editing
- `src/modules/approval` — approval workflows (company- and admin-level)

These modules are otherwise isolated from core Medusa modules (product, cart, order, etc.); relationships between them are expressed as **module links** in `src/links/*.ts` (e.g. `company-carts.ts`, `cart-approvals.ts`, `employee-customer.ts`, `order-company.ts`, `quote-links.ts`) rather than direct foreign keys. When tracing how a company/employee/quote/approval relates to a core entity, check `src/links` first.

Business logic that spans modules lives in `src/workflows/{company,employee,order,quote,approval}/`, each split into `steps/` and `workflows/`. Cart/order lifecycle hooks that plug B2B logic (spending limits, approval requirements) into core Medusa workflows are in `src/workflows/hooks/` (`cart-created.ts`, `order-created.ts`, `validate-add-to-cart.ts`, `validate-cart-completion.ts`, `validate-update-cart.ts`).

API routes mirror this domain split under `src/api/{admin,store}/{approvals,companies,quotes}`, with route-level middleware in `src/api/{admin,store}/middlewares.ts` (auth/scoping, e.g. `ensure-role.ts` for admin role checks). Custom Admin dashboard pages/widgets live in `src/admin/routes` and `src/admin/components`, consuming the same store/admin APIs via hooks in `src/admin/hooks`.

`src/api/key-exchange/route.ts` is Railway-specific glue: it exposes the store's publishable API key so the storefront can fetch it at boot instead of requiring it to be configured out-of-band.

### Backend: file storage (S3 vs local)

`medusa-config.ts` decides the file storage provider at boot based on env vars:
- New-style `S3_*` vars (Railway Buckets go through a **read-only proxy**, since Railway Buckets don't support public objects — see root `README.md` for the proxy setup and required variable mapping).
- Legacy `MINIO_*` vars are still supported as a fallback if no `S3_*` vars are set.
- If neither is fully configured, it falls back to local disk storage (`@medusajs/medusa/file-local`), which is explicitly ephemeral on Railway — don't rely on it beyond local dev.

`REDIS_URL` presence similarly toggles event bus/cache/workflow-engine between Redis-backed and in-memory implementations — in-memory is fine for local dev but not for multi-instance Railway deployments.

### Storefront: region/routing and data layer

`src/middleware.ts` handles country-code-prefixed routing (`/[countryCode]/...`): it fetches Medusa regions on first request, caches the country→region map for 1 hour, and redirects any URL missing a valid country prefix. It runs on the Edge runtime, so it uses raw `fetch` against `NEXT_PUBLIC_MEDUSA_BACKEND_URL` rather than the Medusa JS SDK. Region detection order: URL prefix → `x-vercel-ip-country`/`cf-ipcountry` header → `NEXT_PUBLIC_DEFAULT_REGION` → first available region.

Server-side data fetching to the Medusa backend is centralized in `src/lib/data/*.ts` (one file per domain: `cart.ts`, `companies.ts`, `quotes.ts`, `approvals.ts`, `orders.ts`, etc.) rather than scattered through components; the SDK client itself is configured once in `src/lib/config.ts`. Feature UI is organized by domain under `src/modules/{cart,checkout,account,quotes,products,store,...}`, each with `components/` and `templates/`.

`NEXT_PUBLIC_MEDIA_HOSTNAME` (paired with the backend's bucket proxy) controls where product images are loaded from; legacy deployments can instead set `NEXT_PUBLIC_MINIO_ENDPOINT`.

## task-observer activation

Before the first tool call of any session — and before writing or
proposing a plan, not merely before executing one — invoke the
task-observer skill AND execute its Session Start Protocol (storage
check, frontmatter scan, review trigger). Loading the skill and running
the protocol are separate steps; a session that loads the file and stops
has activated nothing. Any turn that will involve a tool call counts; do
not classify the session as "too simple" from its opening message.

After completing each task, check the observation records written this
session and report a one-line summary (ids and titles, or "none logged
and why"). This is the activation backstop: it forces a look at the log,
so a session that silently skipped the protocol is discovered at the
first task boundary instead of never.

Loading a skill is not complete until you have queried the observation
log for OPEN observations naming it and read their bodies:
  grep -l "skill:.*<skill-name>" \
    C:\Users\pavel\.claude\projects\C--Users-pavel-Documents-e-commerce-abel-medusa-b2b-for-railway-main\memory\skill-observations\observation-log\*.md
Apply their insights to the current work, even if the skill file hasn't
been updated yet. Run this at every skill load, however many skills load
in one session. The session-start scan does not cover it: that is a
frontmatter sweep over every observation at session start, this is a
body-level lookup for one skill at the moment its rules are applied.

The task-observer workspace for this project is:
  C:\Users\pavel\.claude\projects\C--Users-pavel-Documents-e-commerce-abel-medusa-b2b-for-railway-main\memory
Every path the skill uses derives from that root and nothing else:
  C:\Users\pavel\.claude\projects\C--Users-pavel-Documents-e-commerce-abel-medusa-b2b-for-railway-main\memory\skill-observations\observation-log\   (the log)
  C:\Users\pavel\.claude\projects\C--Users-pavel-Documents-e-commerce-abel-medusa-b2b-for-railway-main\memory\skill-observations\cross-cutting-principles.md
  C:\Users\pavel\.claude\projects\C--Users-pavel-Documents-e-commerce-abel-medusa-b2b-for-railway-main\memory\skill-updates\                        (staging root)
  C:\Users\pavel\.claude\projects\C--Users-pavel-Documents-e-commerce-abel-medusa-b2b-for-railway-main\memory\skill-updates\PENDING.md              (staging manifest)
Never resolve any of them from the current working
directory — a cwd inside an ephemeral checkout (a git worktree, a temporary
clone) is torn down and takes the log with it. Never place the workspace
inside a skills-discovery directory or any path linked into one. If this
environment mints a separate project identity per checkout, or more than
one agent works this project, the pinned path above is the single shared
location; do not derive one per session, tool or project.

## Railway deployment notes

See root `README.md` for the full picture (required Railway resources, bucket/proxy variable mapping, update procedure). Key points relevant to code changes:
- Both services keep their `backend/` and `storefront/` roots intentionally, to match existing Railway template configuration — don't restructure/move them.
- `backend`'s `start` script always runs `init-backend` (migrations + first-boot setup) before starting the built server; don't assume migrations have already been applied when reasoning about production boot behavior.
- Media URLs are stored at upload time — changing `S3_FILE_URL` after files were uploaded breaks existing URLs; there is no code-side migration for this (see README's "Updating an existing deployment").
