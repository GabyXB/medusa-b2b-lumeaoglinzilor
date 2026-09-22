# 17 — Integrare analytics în Admin panel

Status: IMPLEMENTAT (2026-09-07) — toate fazele aplicate. Endpoint-urile Admin +
comerț verificate prin API; storefront randează scriptul; `tsc --noEmit` curat pe
backend + storefront. Rămâne verificarea `[live]` din `testare.md` §3 (trafic real
în Umami, widget/pagina în Admin, flux SSO în browser) + schimbarea parolei Umami.
Detalii complete: `documentatie/10-analytics-umami.md` (§22).

## Cerință
Analytics self-hosted, accesibil atât standalone cât și din Admin panel:
- **Full dashboard** → `http://analytics.localhost` (Umami, interfata proprie).
- **Rezumat** → pagina + widget-uri în Admin Medusa (trafic + KPI comerciale).
- Cine e logat în Admin Medusa să fie logat automat și în Umami (SSO ușor, vezi Faza 3).

## Decizii (fixate)
| Aspect | Alegere |
|--------|---------|
| Tool | **Umami** self-host (container Docker, langa infra existenta) |
| Ce masuram (Umami) | trafic storefront + evenimente comportament (add-to-cart, begin-checkout, purchase) |
| Ce masuram (Medusa) | KPI comerciale (revenue, AOV, nr comenzi, top produse) — din datele proprii, NU Umami |
| UI in Admin | pagina embed (rezumat) + 2 widget-uri; buton „Deschide dashboard complet" → `analytics.localhost` |
| Consimtamant cookie | nu e necesar (Umami nu foloseste cookie-uri de tracking) |
| Tracking pe Admin | NU — doar storefront |

## Arhitectură țintă
```
Browser ──http──> nginx (medusa-nginx :80)
  www.localhost        -> storefront (host :8000)
  panel.localhost      -> backend + Admin (host :9000)
  analytics.localhost  -> umami (container :3000)          [NOU]

docker-compose.yml:
  nginx        (existent)
  umami        ghcr.io/umami-software/umami:postgresql-latest   [NOU]
  umami-db     postgres:15-alpine  + volum umami-db-data        [NOU]
  (medusa-redis ramane container separat, neatins)
```
Umami are propriul Postgres dedicat (`umami-db`) — izolat de baza Medusa. nginx
și umami comunică pe rețeaua compose (`umami:3000`).

---

## Faza 0 — Rollback (ÎNAINTE de orice editare)
- `ROLLBACK.md`: secțiune „17 — analytics admin" cu pașii de revert.
- `rollback/17-analytics-admin/`: copii ale fișierelor atinse înainte de modificare
  (`docker-compose.yml`, `infra/nginx/conf.d/medusa.conf`, `storefront/src/app/layout.tsx`,
  fișierele de componente atinse în Faza 2).
- Revert = `docker compose down` pe serviciile noi + `docker volume rm` pe `umami-db-data`
  + restaurare fișiere + ștergere directoare noi (`backend/src/admin/routes/analytics`,
  `backend/src/api/admin/analytics`, `backend/src/admin/widgets/analytics-*`, `infra/nginx/html`).

## Faza 1 — Infra (Umami + proxy)
**Fișiere:**
- `docker-compose.yml` — servicii noi:
  - `umami-db`: `postgres:15-alpine`, `POSTGRES_DB=umami`, user/parola din env,
    volum `umami-db-data`, healthcheck `pg_isready`.
  - `umami`: imagine `ghcr.io/umami-software/umami:postgresql-latest`,
    `DATABASE_URL=postgresql://umami:${UMAMI_DB_PASSWORD}@umami-db:5432/umami`,
    `APP_SECRET=${UMAMI_APP_SECRET}`, `depends_on: umami-db (healthy)`,
    `restart: unless-stopped`, fără port publicat pe host (doar prin nginx).
  - `nginx`: adaugă `depends_on: umami` (opțional) — rămâne pe rețeaua default compose.
- `infra/nginx/conf.d/medusa.conf` — bloc `server` nou:
  ```
  server {
      listen 80;
      server_name analytics.localhost;
      include snippets/security-headers.conf;
      client_max_body_size 5m;

      # Bridge SSO (pagina statica, vezi Faza 3)
      location = /sso {
          root /etc/nginx/html;
          try_files /sso.html =404;
      }
      location / {
          proxy_pass http://umami:3000;
          include snippets/proxy-common.conf;
      }
  }
  ```
  (upstream direct `umami:3000`; nu prin `host.docker.internal` — Umami e în compose.)
- `docker-compose.yml` — montează `./infra/nginx/html:/etc/nginx/html:ro` la serviciul nginx.
- `.env` root / `.env.example` — `UMAMI_APP_SECRET`, `UMAMI_DB_PASSWORD`.
- `comenzi.md` — linia de hosts: `127.0.0.1 analytics.localhost`; comenzi `pnpm nginx:*` neschimbate.
- `README.md` root — mențiune scurtă serviciu analytics.

**Manual după Faza 1:**
1. `pnpm nginx:up` (recrează containerele cu noile servicii).
2. Login Umami (`analytics.localhost`, user implicit `admin` / `umami` → schimbă parola).
3. Add website „Storefront" → notează **Website ID**.
4. Settings → Websites → Get share URL → activează → notează **Share URL / share ID**.
5. Settings → API → creează **API key** (pentru widget-urile Medusa).
6. Pune în `backend/.env`: `UMAMI_BASE_URL=http://umami:3000` (server-to-server),
   `UMAMI_PUBLIC_URL=http://analytics.localhost`, `UMAMI_WEBSITE_ID=...`,
   `UMAMI_SHARE_ID=...`, `UMAMI_API_KEY=...`, `UMAMI_USERNAME=...`, `UMAMI_PASSWORD=...`.
7. Pune în `storefront/.env`: `NEXT_PUBLIC_UMAMI_SRC=http://analytics.localhost/script.js`,
   `NEXT_PUBLIC_UMAMI_WEBSITE_ID=...`.

## Faza 2 — Tracking în storefront
**Fișiere:**
- `storefront/src/app/layout.tsx` — `next/script` cu `strategy="afterInteractive"`,
  randat DOAR dacă `process.env.NEXT_PUBLIC_UMAMI_SRC` && `NEXT_PUBLIC_UMAMI_WEBSITE_ID`
  sunt setate. `data-website-id`, `data-do-not-track="true"`, fără `data-domains` în dev.
- `storefront/src/lib/util/analytics.ts` (NOU) — helper `track(event, data?)` care apelează
  `window.umami?.track(...)` safe (no-op dacă lipsește). Un singur punct de import.
- Evenimente (fișiere de confirmat exact la deschiderea Fazei 2, estimativ):
  - add-to-cart: `storefront/src/modules/products/components/product-actions/index.tsx`
  - begin-checkout: butonul „spre checkout" din `storefront/src/modules/cart/...`
  - purchase: pagina order confirmation `storefront/src/modules/order/templates/order-completed-template.tsx`
    (event `purchase` cu `{ value, currency, items }`).
- Fără modificări de layout vizual; doar handlere.

**Regula proiect:** înainte de Faza 2 listez fișierele exacte + diff-ul, aștept confirmare.

## Faza 3 — SSO ușor Medusa → Umami
Umami CE nu are OIDC/SSO. Soluție: **bridge token**, pornit din Admin Medusa.

- `backend/src/api/admin/analytics/sso/route.ts` (NOU) — `GET`, protejat de sesiunea
  admin Medusa (middleware admin existent). Face server-side `POST ${UMAMI_BASE_URL}/api/auth/login`
  cu `UMAMI_USERNAME`/`UMAMI_PASSWORD`, primește `token`, îl întoarce ca JSON
  `{ token, url: UMAMI_PUBLIC_URL }`. Token-ul Umami e JWT cu viața lui — nu-l persistăm.
- `infra/nginx/html/sso.html` (NOU) — pagină statică servită la `analytics.localhost/sso`.
  Citește `location.hash` (`#token=...`), scrie `localStorage['umami.auth'] = token`,
  apoi `location.replace('/')`. ~15 linii, fără dependințe.
- Flux: în pagina Admin (Faza 4) butonul „Deschide dashboard complet" → fetch la
  `/admin/analytics/sso` → deschide `${url}/sso#token=${token}` în tab nou → Umami logat.
- Dacă utilizatorul merge direct pe `analytics.localhost` fără bridge: login normal Umami
  (un cont admin partajat; browserul reține sesiunea). Documentat ca atare.
- `SECURITATE.md`: token doar peste rețea locală acum; la HTTPS/domeniu real →
  `#fragment` nu pleacă la server, dar de re-evaluat (ideal: cookie `HttpOnly` pe
  subdomeniu comun + `SameSite=Lax`). Notă TODO explicită.

## Faza 4 — Admin: pagină embed + widget-uri
**Pagina:**
- `backend/src/admin/routes/analytics/page.tsx` (NOU) — `defineRouteConfig({ label: "Analytics", icon: ChartBar })`.
  Conținut:
  - `<iframe src="${UMAMI_PUBLIC_URL}/share/${UMAMI_SHARE_ID}/Storefront">` (read-only, fără login).
  - Buton „Deschide dashboard complet ↗" → fluxul SSO din Faza 3.
  - Config expus la client prin `backend/src/api/admin/analytics/config/route.ts` sau
    injectare la build (`UMAMI_PUBLIC_URL`, `UMAMI_SHARE_ID`).

**Rute API backend (NOU, sub `backend/src/api/admin/analytics/`):**
- `traffic/route.ts` — `GET`, proxy server-side către
  `${UMAMI_BASE_URL}/api/websites/${UMAMI_WEBSITE_ID}/stats?startAt=&endAt=` cu header
  `x-umami-api-key: ${UMAMI_API_KEY}`. Întoarce `{ pageviews, visitors, visits, bounces }`
  pentru ultimele 30 zile. Cache 5 min (in-memory).
- `commerce/route.ts` — `GET`, agregare din modulul order Medusa:
  comenzi ultimele 30 zile → `{ orderCount, revenue, aov, currency, topProducts: [{title, qty, revenue}] }`.
  Folosește `query.graph` / order module service; exclude comenzi anulate.

**Widget-uri (NOU, `backend/src/admin/widgets/`):**
- `analytics-traffic-widget.tsx` — zonă `order.list.before` — 3 cifre (vizitatori,
  pageviews, bounce rate) + link spre pagina Analytics.
- `analytics-commerce-widget.tsx` — zonă `order.list.before` — revenue 30z, AOV,
  nr comenzi, mini-listă top 3 produse.
- Ambele: `@medusajs/ui` (`Container`, `Heading`, `Text`, `Badge`), `useQuery` pe rutele de mai sus.

## Faza 5 — Documentație
- `documentatie/` — fișier/секțiune nouă „Analytics (Umami + Admin)": ce s-a adăugat,
  env vars, fluxul SSO, cum se schimbă perioada. Update `documentatie/README.md` (cuprins + `§N → fișier`).
- `tasks/README.md` — status task 17 → DONE (după verificare).
- `SECURITATE.md` — secțiune „Analytics self-host": fără third-party, API key doar server-side,
  TODO token-in-fragment la HTTPS, Umami DB izolat, `data-do-not-track`.
- `testare.md` — pași: event apare în Umami, widget-urile încarcă, SSO deschide logat,
  `analytics.localhost` accesibil standalone.

---

## Ordine de execuție & puncte de confirmare
1. Faza 0 (rollback docs) — fără confirmare separată, e pregătire.
2. Faza 1 — outline diff `docker-compose.yml` + `medusa.conf` → confirmare → aplic → test manual Umami.
3. Faza 3 (bridge) — mic, îl fac cu Faza 4.
4. Faza 4 — outline fișiere → confirmare → aplic.
5. Faza 2 — listă fișiere componente + diff → confirmare → aplic.
6. Faza 5 — docs.

## Zone probabile de atins (recap)
- `docker-compose.yml`, `infra/nginx/conf.d/medusa.conf`, `infra/nginx/html/sso.html` (nou)
- `.env` / `.env.example` root, `backend/.env`, `storefront/.env`, `comenzi.md`, `README.md`
- `storefront/src/app/layout.tsx`, `storefront/src/lib/util/analytics.ts` (nou), ~3 componente
- `backend/src/admin/routes/analytics/page.tsx` (nou)
- `backend/src/api/admin/analytics/{traffic,commerce,sso,config}/route.ts` (nou)
- `backend/src/admin/widgets/analytics-{traffic,commerce}-widget.tsx` (nou)
- `ROLLBACK.md` + `rollback/17-analytics-admin/`, `documentatie/`, `securitate/` (`SECURITATE.md`), `testare.md`, `tasks/README.md`

## Riscuri / de urmărit
- Imaginea Umami rulează migrațiile singură la prima pornire — prima cerere poate întârzia.
- `localStorage['umami.auth']`: cheia exactă se verifică pe versiunea instalată (poate fi
  `umami.auth` sau alt nume) înainte de a finaliza `sso.html`.
- Endpoint API Umami (`/api/websites/:id/stats`, header `x-umami-api-key`) — de confirmat pe
  versiunea instalată (API-ul s-a schimbat între v1 și v2).
- Share URL path (`/share/:shareId/:name`) — de confirmat după activare.
