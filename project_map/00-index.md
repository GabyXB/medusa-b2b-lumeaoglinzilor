# Project Map — index

Scop: la începutul unui task, deschizi **doar** acest fișier + fișierul de grup relevant,
în loc să scanezi tot repo-ul. Reduce token usage și timpul de orientare.

- Repo: distribuție Railway a Medusa B2B Starter. Două servicii independente în același repo:
  `backend/` (Medusa 2.17.2 server + Admin) și `storefront/` (Next.js 15.5). Fără `package.json` la rădăcină. pnpm 10.
- Înlocuiește vechiul `harta-fisiere.md` (mai grosier, verificat 2026-08-27). Referințele de proces
  și doc rămân în `CLAUDE.md`, `documentatie/`, `securitate/`, `tasks/`.
- Ultima scanare completă: 2026-09-10.

## Cum se folosește pe grupuri

| Lucrezi la... | Deschizi |
|---|---|
| UI storefront (pagini, componente, layout) | `00-index.md` + `storefront-modules-ui.md` (+ `storefront-routing.md` dacă atingi rute) |
| Fetch date storefront / SDK / utils | `00-index.md` + `storefront-data-layer.md` |
| Rutare, middleware, i18n, SEO storefront | `00-index.md` + `storefront-routing.md` |
| Module custom backend (company/quote/approval/invoice/etc.) | `00-index.md` + `backend-modules.md` |
| Rute API backend (admin/store) | `00-index.md` + `backend-api-routes.md` |
| Logică cross-modul (workflows, hooks pe cart/order) | `00-index.md` + `backend-workflows.md` |
| Admin dashboard custom (pagini, widget-uri, componente) | `00-index.md` + `backend-admin-ui.md` |
| Links, subscribers, jobs, scripturi, seed, types backend | `00-index.md` + `backend-glue.md` |
| Docker, nginx, config build, env, CI, restart scripts | `00-index.md` + `config-and-infra.md` |
| Date statice (localități RO, coduri poștale, assets) | `00-index.md` + `data-assets.md` |

## Grupuri

| Fișier | Ce conține |
|---|---|
| [storefront-routing.md](storefront-routing.md) | `storefront/src/app/**` (App Router, route groups `(main)`/`(checkout)`, `[countryCode]`, parallel routes `@dashboard`/`@login`), `middleware.ts`, `i18n/`, `robots.ts`, `sitemap.ts`, healthcheck route |
| [storefront-data-layer.md](storefront-data-layer.md) | `storefront/src/lib/**` — `data/` (un fișier per domeniu, server-side fetch la Medusa), `util/`, `context/`, `hooks/`, `config.ts`, `site-config.ts`, `constants.tsx`, `auth/` |
| [storefront-modules-ui.md](storefront-modules-ui.md) | `storefront/src/modules/**` — UI pe domenii (account, cart, checkout, products, store, home, layout, order, quotes, common, skeletons, ...), `styles/`, `types/` |
| [backend-modules.md](backend-modules.md) | `backend/src/modules/**` — modulele custom (company, quote, approval, invoice, colete-online, fx-rate, search, smtp-notifications, email-code-verification, contact-info, legal-page, ...): `service.ts` + `index.ts` + `models/` + `migrations/` |
| [backend-api-routes.md](backend-api-routes.md) | `backend/src/api/**` — rute `admin/` și `store/`, middleware pe rute, validators, query-config, `key-exchange/`, `ensure-role` |
| [backend-workflows.md](backend-workflows.md) | `backend/src/workflows/**` — logică cross-modul pe domenii (`steps/` + `workflows/`) + `hooks/` care se leagă în workflow-urile core Medusa (cart/order lifecycle, spending limits, approvals) |
| [backend-admin-ui.md](backend-admin-ui.md) | `backend/src/admin/**` — pagini custom (`routes/`), `widgets/`, `components/`, `hooks/`, `lib/` (inclusiv auto-price-injector), `i18n/`, `utils/` |
| [backend-glue.md](backend-glue.md) | `backend/src/{links,subscribers,jobs,scripts,migration-scripts,lib,utils,types}/**` + `medusa-config.ts` — module links, event subscribers, scheduled jobs, scripturi ops/seed, config storage/Redis, tipuri partajate |
| [config-and-infra.md](config-and-infra.md) | rădăcină: `docker-compose.yml`, `infra/nginx/**`, `*.ps1` (hard/soft restart), `.github/**`; per-serviciu: `package.json`, `tsconfig`, `tailwind.config`, `next.config.js`, `next-sitemap.js`, `check-env-variables.js`, `jest.config`, fișiere `.env*` (doar rol, fără valori) |
| [data-assets.md](data-assets.md) | `localitati-master/**` (județe/orașe/coduri poștale RO + generator JSON), `storefront/src/lib/data/ro-postal-codes.json`, `backend/static/**` (seed images), alte assets binare — sumarizat la nivel de pattern |
| [misc.md](misc.md) | Orice fișier semnificativ care nu se încadrează în grupurile de mai sus (creat doar dacă apare ceva; semnalat explicit) |

## Convenții de organizare ale proiectului

- **Backend module pattern**: fiecare modul în `src/modules/<name>/` cu `service.ts`, `index.ts`,
  `models/`, `migrations/`. Modulele custom sunt izolate de modulele core Medusa; relațiile se
  exprimă prin **module links** în `src/links/*.ts`, nu prin foreign keys.
- **Backend workflows**: logica ce traversează module stă în `src/workflows/<domain>/{steps,workflows}/`.
  Hook-urile de lifecycle cart/order sunt în `src/workflows/hooks/`.
- **Backend API**: `src/api/{admin,store}/<domain>/` cu `route.ts`, `middlewares.ts`, `validators.ts`,
  `query-config.ts`; rutele din segment `[id]` sub-folder.
- **Storefront routing**: `src/app/[countryCode]/` prefixat pe țară (vezi `middleware.ts`); route groups
  `(main)` și `(checkout)`; parallel routes `@dashboard`/`@login` în `account/`.
- **Storefront data**: fetch server-side centralizat în `src/lib/data/*.ts` (un fișier per domeniu),
  nu împrăștiat în componente. SDK configurat o singură dată în `src/lib/config.ts`.
- **Storefront UI**: organizat pe domenii în `src/modules/<domain>/` cu `components/` și `templates/`.
- Grupurile mari și repetitive (ex: `modules/common/icons/*`, `modules/skeletons/*`) sunt sumarizate
  la nivel de pattern, nu fișier cu fișier.

## Întreținere

- La adăugare/ștergere/mutare de fișiere semnificative într-o sesiune, se actualizează fișierul de
  grup afectat **ca parte a task-ului**, incremental (nu regenerare completă).
- La refactor major care schimbă rolul unui fișier, se actualizează descrierea lui.
- Se actualizează data „Ultima scanare completă" doar la re-scanări complete.
