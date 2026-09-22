# §22 — Analytics self-host (Umami) + Admin (task 17)

Data: 2026-09-07. Task: `tasks/17-analytics-admin.md`.

Analytics web self-hostat (Umami) pentru storefront, plus un rezumat în Admin
(pagină + widget) și un buton care deschide dashboardul complet Umami deja logat
(SSO ușor din sesiunea de admin Medusa).

## 22.1 De ce Umami

Ales dintre Umami / Plausible CE / PostHog / Matomo: privacy-first, **fără
cookie-uri de tracking** (deci fără banner de consimțământ), lightweight, se
aliniază cu pivotul self-hosting (rulează în Docker lângă nginx). KPI comerciale
(venit, AOV, top produse) NU vin din Umami — se calculează din comenzile Medusa.

## 22.2 Infrastructură (Faza 1)

`docker-compose.yml` (rădăcină) — două servicii noi + un volum:

| Serviciu | Imagine | Rol |
|---|---|---|
| `umami` | `ghcr.io/umami-software/umami:postgresql-latest` | app Next.js. Port `127.0.0.1:3000` publicat (doar loopback) pentru procesele de pe host; browserul intră prin nginx. |
| `umami-db` | `postgres:15-alpine` | Postgres dedicat, izolat de baza Medusa. Volum `umami-db-data`. Fără port pe host. |

`infra/nginx/conf.d/medusa.conf` — server block nou `analytics.localhost`:
- proxy la `umami:3000` (resolver DNS Docker `127.0.0.11` + variabilă în `proxy_pass`
  ca nginx să nu cadă la boot dacă Umami încă pornește);
- `location = /sso` → pagina statică `infra/nginx/html/sso.html` (bridge SSO).

nginx montează în plus `./infra/nginx/html:/etc/nginx/html:ro`.

`package.json` (rădăcină): `analytics:up` / `analytics:logs` / `analytics:down`.
**Atenție:** `pnpm nginx:down` (= `docker compose down`) oprește acum și analytics.

### Variabile de mediu

`.env` (rădăcină, gitignored) — citit de `docker compose`:
```
UMAMI_APP_SECRET=<random hex 32>
UMAMI_DB_PASSWORD=<random>
```
`backend/.env`:
```
UMAMI_BASE_URL=http://localhost:3000        # backend-ul (pe host) → API Umami
UMAMI_PUBLIC_URL=http://analytics.localhost  # ce deschide browserul (prin nginx)
UMAMI_WEBSITE_ID=<uuid din Umami>
UMAMI_SHARE_ID=<id-ul din share URL>
UMAMI_API_KEY=                               # neutilizat (login user/parolă)
UMAMI_USERNAME=admin
UMAMI_PASSWORD=umami                          # DE SCHIMBAT
```
`storefront/.env.local`:
```
NEXT_PUBLIC_UMAMI_SRC=http://analytics.localhost/script.js
NEXT_PUBLIC_UMAMI_WEBSITE_ID=<uuid>
UMAMI_INTERNAL_URL=http://localhost:3000     # doar pentru evenimente server-side
```

> `*.localhost`: Chrome/Firefox rezolvă automat la loopback (browserul merge fără
> hosts). Node NU — de aceea backend-ul și SSR-ul storefront folosesc portul
> `localhost:3000`, nu `analytics.localhost`.

### Setup manual (o singură dată)

1. `pnpm analytics:up` apoi `pnpm nginx:reload`.
2. `http://analytics.localhost` → login `admin`/`umami` → schimbă parola.
3. Add website „Storefront" → **Website ID**; enable share URL → **share ID**.
4. Completează `backend/.env` + `storefront/.env.local`, apoi `pnpm soft-restart`.

## 22.3 Tracking storefront (Faza 2)

Exista deja un wrapper `track()` în `storefront/src/lib/util/analytics.ts`,
cablat în 9 puncte (`src/lib/data/*`): `add_to_cart`, `order_completed`,
`quote_created/accepted/message_created`, `company_created`, `employee_created`,
`customer_logged_in/out`. Era no-op; acum:

- **client** (`window` definit): `window.umami.track(event, data)`;
- **server** (Server Actions / RSC): `fetch` „fire-and-forget" la `${UMAMI_INTERNAL_URL}/api/send`
  (nu se face `await` — nu poate întârzia finalizarea comenzii; timeout 2s; erorile sunt înghițite).
- Dacă `NEXT_PUBLIC_UMAMI_*` lipsesc → no-op total.

Fișiere:
- `src/modules/common/components/umami-script/index.tsx` (nou) — `next/script`
  cu `data-website-id` + `data-do-not-track="true"` (respectă DNT din browser),
  randat doar când env-ul e setat. Inclus în `src/app/layout.tsx`.
- `src/modules/order/components/track-purchase/index.tsx` (nou) — event `purchase`
  client-side pe pagina de confirmare (`{ order_id, value, currency, items }`),
  o singură dată per comandă (guard `sessionStorage`). Randat în
  `order-completed-template.tsx`. (Evenimentul „banilor" nu depinde de `track()` server.)

## 22.4 Admin — pagină + widget (Fazele 3–4)

Rute API (auto-autentificate ca orice `/admin/*`):
- `GET /admin/analytics/summary` — `{ traffic (Umami, 30z), commerce (comenzi Medusa
  30z: orderCount, revenue, aov, currency dominantă, top 5 produse după venit) }`.
  Comenzile anulate excluse.
- `GET /admin/analytics/config` — `{ enabled, publicUrl, shareId }` (bundle-ul admin
  nu vede `process.env`).
- `GET /admin/analytics/sso` — login server-side la Umami, întoarce `{ url, token }`.

`backend/src/lib/umami.ts` — client comun: login cu user/parolă + cache JWT în
proces (1h), retry o dată la 401, `getUmamiStats(startAt, endAt)`.

`backend/src/admin/routes/analytics/page.tsx` — pagina „Analytics" (icon `ChartBar`):
carduri KPI (trafic + vânzări + top produse) + buton „Deschide dashboardul complet ↗".

`backend/src/admin/widgets/analytics-widget.tsx` — zona `order.list.before`:
4 cifre (venit / comenzi / AOV / vizitatori) + link spre pagină.

### SSO ușor Medusa → Umami

Umami CE nu are OIDC. Bridge cu token:
1. Pagina Admin cere `GET /admin/analytics/sso` (protejat de sesiunea admin).
2. Backend-ul face login la Umami și întoarce JWT-ul.
3. `window.open('http://analytics.localhost/sso#token=<jwt>')`.
4. `infra/nginx/html/sso.html`: citește `#token` (fragmentul **nu** ajunge la
   server / logurile nginx), îl validează cu `GET /api/me`, îl scrie în
   `localStorage['umami.auth']`, redirect la `/dashboard`.
5. Fără bridge (acces direct pe `analytics.localhost`) → login normal Umami.

## 22.5 Securitate

- Totul self-host, zero third-party. Umami nu pune cookie-uri de tracking.
- `UMAMI_API_KEY`/`USERNAME`/`PASSWORD`, `UMAMI_APP_SECRET`, `UMAMI_DB_PASSWORD`
  doar în `.env` (gitignored), folosite **doar server-side**.
- `umami` + `umami-db`: fără port public (umami doar pe loopback).
- SSO: `/admin/analytics/sso` gated de sesiunea admin; token în fragment
  (nu în loguri); `sso.html` validează token-ul înainte de a-l stoca (blochează
  fixarea de sesiune printr-un link fabricat).
- **TODO la HTTPS / domeniu real:** token-ul ajunge în history + `localStorage` pe
  `analytics.localhost` — OK pe loopback HTTP, de reevaluat (ideal cookie `HttpOnly`
  pe subdomeniu părinte comun). Vezi `securitate/06-infrastructura-windows.md` §8.10.
- Schimbă parola `admin`/`umami` și actualizează `UMAMI_PASSWORD`.

## 22.6 Rollback

`ROLLBACK.md` → „Task 17 — Analytics în Admin (Umami)". Backup-uri în
`rollback/17-analytics-admin/`.
