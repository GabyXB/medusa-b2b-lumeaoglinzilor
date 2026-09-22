# config-and-infra — build config, env, Docker, nginx, CI, restart scripts

## Rădăcină repo

| Fișier | Rol |
|---|---|
| `package.json` (root) | **Doar** convenience scripts pentru dev local (`soft-restart`, `hard-restart`, `nginx:*`, `meili:*`). NU e folosit de Railway; `backend/` și `storefront/` rămân servicii independente. |
| `docker-compose.yml` | Infra locală self-hosting (Windows + Docker Desktop): `nginx` (reverse proxy) + `meilisearch` (căutare produse, task 25, port `127.0.0.1:7700`, volum `meilisearch-data`). Backend/storefront rulează pe host prin `pnpm dev`, NU în Docker. Redis e în containerul separat `medusa-redis`. Citește `.env` rădăcină (`MEILI_MASTER_KEY`). |
| `hard-restart.ps1` | Omoară toate procesele node ale proiectului (inclusiv orfani), curăță `.next`, pornește Redis, relansează backend + storefront detașat (logs în `logs/*.log`). |
| `soft-restart.ps1` | Repornește doar dev servers backend + storefront (fără curățare cache). |
| `.env`, `.env.example` | Env la nivel de rădăcină — folosit doar de `docker-compose.yml` (MeiliSearch). |
| `.gitignore` | (Notă: repo-ul NU are `.git` — vezi memoria `no_git_repo`. Folderul `rollback/` de backup-uri manuale a fost șters 2026-09-22 — nu mai există nicio cale de undo.) |
| `.github/ISSUE_TEMPLATE/bug-report.yml` | Template GitHub issue (nefolosit local; fără workflow-uri CI). |

## `infra/nginx/**` — reverse proxy local

| Fișier | Rol |
|---|---|
| `infra/nginx/conf.d/medusa.conf` | Server blocks: `www.localhost`/`api.*` → storefront:8000/backend:9000, `panel.localhost`/`panel.*` → backend:9000 (+ `/app` Admin + `location = /admin-csp-report`, suprascrie `Content-Type` la `application/json`). |
| `infra/nginx/snippets/proxy-common.conf` | Headere proxy comune (Host, X-Forwarded-*, WebSocket upgrade). |
| `infra/nginx/snippets/security-headers.conf` | Headere de securitate generice (HSTS, X-Frame-Options, Permissions-Policy etc. — vezi `securitate/`). CSP e per-server, în snippet-uri separate. |
| `infra/nginx/snippets/csp-admin.conf` | `Content-Security-Policy-Report-Only` pentru Admin (A.1, `planificare_2.md`), inclus doar pe server block-ul `panel.*`. Strict — fără `unsafe-inline`/`unsafe-eval` (bundle Vite fără scripturi/stiluri inline). |
| `infra/nginx/README.md` | Setup hosts file + comenzi `pnpm nginx:*`. |

Vezi și memoria `nginx_reverse_proxy`.

## `backend/` — config serviciu

| Fișier | Rol |
|---|---|
| `backend/medusa-config.ts` | Config central Medusa — detaliat în `backend-glue.md`. |
| `backend/package.json` | Deps + scripturi (`dev`, `build`, `start`, `test:*`, `seed`). pnpm 10. |
| `backend/tsconfig.json`, `src/admin/tsconfig.json` | TS config server + admin (separat). |
| `backend/tailwind.config.js` | Tailwind pentru extensiile Admin. |
| `backend/jest.config.js`, `integration-tests/setup.js` | Config Jest (3 suite după `TEST_TYPE`), boot Medusa real pe `.env.test`. |
| `backend/.env`, `.env.template`, `.env.test` | Env runtime / template / test. `.env.template` = referință variabile. |
| `backend/.npmrc`, `.vscode/settings.json`, `.gitignore` | Config pnpm / editor. |
| `backend/output.txt` | Artefact temporar (log) — nu e cod. |

## `storefront/` — config serviciu

| Fișier | Rol |
|---|---|
| `storefront/package.json` | Deps + scripturi (`dev`, `build`, `start`, `lint`) prin `medusajs-launch-utils`. |
| `storefront/next.config.js` | Config Next 15.5 (image domains — `NEXT_PUBLIC_MEDIA_HOSTNAME`, headers, redirects). |
| `storefront/next-sitemap.js` | Config `next-sitemap` (post-build sitemap). |
| `storefront/check-env-variables.js` | Rulat pre-build/dev: validează env obligatorii, oprește boot-ul dacă lipsesc. |
| `storefront/tsconfig.json`, `next-env.d.ts` | TS config. |
| `storefront/tailwind.config.js`, `postcss.config.js` | Tailwind + PostCSS (tema „Vitrina": `street-*` chrome, `lamp-*` interior, `brass` accent). |
| `storefront/.eslintrc.js`, `.prettierrc` | Lint/format. |
| `storefront/.env.local`, `.env.template` | Env runtime / template. |
| `storefront/pnpm-workspace.yaml` | Marker workspace pnpm (serviciu izolat). |
