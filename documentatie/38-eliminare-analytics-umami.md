# §64 — Eliminare Analytics Umami (task 17 reversat, cod)

Lotul 3/3 din curățarea payment/accounting/analytics cerută de owner (vezi
`documentatie/36` și `37` pt. loturile 1–2). Acest fișier acoperă doar
**codul aplicației** (backend + storefront + conținut legal). Infra (Docker
`umami`/`umami-db`, nginx `analytics.localhost`, bridge SSO, tunel
Cloudflare) e o decizie separată — vezi nota de la final.

## Ce s-a șters

**Backend:**
- `backend/src/api/admin/analytics/{sso,summary,config}/route.ts`.
- `backend/src/admin/widgets/analytics-widget.tsx` (zonă `order.list.before`).
- `backend/src/admin/routes/analytics/page.tsx` (pagina admin „Analytics").
- `backend/src/lib/umami.ts` (client server-side Umami, login+cache token).
- `UMAMI_*` din `backend/.env` și `backend/.env.template`.

**Storefront:**
- `storefront/src/lib/util/analytics.ts` (wrapper `track()`).
- `storefront/src/modules/common/components/umami-script/` (`<UmamiScript />`).
- `storefront/src/modules/order/components/track-purchase/` (event „purchase").
- `<UmamiScript />` din `layout.tsx`.
- `<TrackPurchase />` din `order-completed-template.tsx`.
- Toate apelurile `track(...)` + import-ul lor: `lib/data/cart.ts`
  (`order_completed`), `customer.ts` (`customer_logged_in`/`_out`),
  `cart-event-bus.ts` (`add_to_cart`), `quotes.ts` (`quote_created`/
  `_accepted`/`_message_created`), `companies.ts` (`company_created`/
  `employee_created`).
- `NEXT_PUBLIC_UMAMI_*`/`UMAMI_INTERNAL_URL` din `storefront/.env.template`.

**Categoria „analytics" din cookie-consent (owner a confirmat eliminarea
completă, nu doar dezactivarea):**
- `ConsentCategory`/`ConsentState`/`DENY_ALL`/`ALLOW_ALL` în
  `lib/util/cookie-consent.ts` — rămân doar `necessary` + `marketing`.
- `ConsentChoice`/`CategoryChoice` în `provider.tsx`/`category-toggles.tsx`
  — rândul „Analiză" scos din `<CookieCategoryToggles>`.
- `acceptAll()`/`rejectAll()` + starea locală din `banner.tsx`/
  `settings-panel.tsx`.
- Cheile `cat.analytics.*` + mențiunile „analytics" din `bannerBody` în
  `messages/{ro,en}/legal.json`.

**Conținut legal (seed + DB live, owner a confirmat atingerea Postgres):**
- `backend/src/scripts/seed-legal-pages.ts` — secțiunea „2.2 Analiză/
  Analytics" scoasă din draftul `/cookie-policy` (RO+EN), „2.3 Marketing"
  renumerotată la „2.2", „trei categorii" → „două categorii"; mențiunea
  „analiză/marketing" din §8 al draftului GDPR redusă la „marketing".
- **DB live** (`legal_page`, handle `cookies` și `gdpr`) — actualizat
  identic prin `UPDATE` direct (paginile legale sunt editabile din Admin,
  deci divergaseră deja de seed; conținutul afișat efectiv pe site trebuia
  aliniat, nu doar sursa de reseed). Backup complet al conținutului vechi
  (`content_ro`/`content_en`) în `rollback/60-eliminare-analytics/db/`.

## Ce a rămas neatins

- Categoria „marketing" din consent — nefolosită încă (niciun script), dar
  nu face parte din cererea de eliminare (doar PayU/SAGA/Analytics).
- `documentatie/10`, `rollback/14-google-admin-analytics-umami.md` — istoric.

## Verificare

`npx tsc --noEmit` curat pe storefront (0 erori) și pe backend (aceeași
eroare preexistentă, nelegată, în `set-stock-acasa-la-abel.ts`).

Rollback: [`rollback/60-eliminare-analytics/README.md`](../rollback/60-eliminare-analytics/README.md).

## §64b — Infra Umami eliminată (owner a confirmat explicit)

Owner a confirmat separat ("Scoate complet infra") eliminarea și a infra
Docker/nginx/Cloudflare, nu doar a codului aplicației:

- **Dump de siguranță** înainte de ștergere: `docker exec medusa-umami-db
  pg_dump -U umami -d umami` → `rollback/60-eliminare-analytics/infra/umami-db-dump.sql`
  (1679 linii) — deși owner a acceptat pierderea istoricului, dump-ul e ieftin
  și reversibil dacă se răzgândește.
- **Containere + volum șterse**: `docker rm -f medusa-umami medusa-umami-db`
  + `docker volume rm ..._umami-db-data` (istoricul de trafic e pierdut,
  conform confirmării).
- **`docker-compose.yml`** — serviciile `umami`/`umami-db` + volumul
  `umami-db-data` scoase; comentariul de la început actualizat (fără
  `analytics:*`, fără `UMAMI_*`).
- **`infra/nginx/conf.d/medusa.conf`** — server block-ul `analytics.localhost`/
  `analytics.lumeaoglinzilor.com` + bridge-ul SSO scos.
  `infra/nginx/html/sso.html` șters.
- **`infra/cloudflared/config.yml`** — intrarea ingress
  `analytics.lumeaoglinzilor.com` + linia din comentariul de setup scoase.
  **Manual, owner**: tunelul trebuie repornit (`cloudflared` re-citește
  config-ul doar la (re)pornire) și înregistrarea DNS
  `analytics.lumeaoglinzilor.com` din dashboard-ul Cloudflare (dacă a fost
  creată cu `tunnel route dns`) rămâne — scoaterea din `ingress` doar face
  cererile să cadă pe catch-all 404, nu șterge DNS-ul; de șters manual din
  Cloudflare dacă owner vrea subdomeniul complet liber.
- **`package.json`** (root) — scripturile `analytics:up`/`analytics:logs`/
  `analytics:down` scoase.
- **`.env`/`.env.example`** (rădăcină) — `UMAMI_APP_SECRET`/`UMAMI_DB_PASSWORD`
  scoase (erau secrete reale în `.env`, backup în
  `rollback/60-eliminare-analytics/infra/root.env.bak`).
- **`comenzi.md`** — secțiunea „Analytics — Umami" + mențiunile din
  secțiunea nginx scoase.
- **`project_map/`** (7 fișiere) actualizate — toate rândurile care
  descriau `lib/umami.ts`, rutele `admin/analytics/*`, widget-ul/pagina
  Admin, `umami-script`, `util/analytics.ts`, categoria „analytics" din
  cookie-consent, config-and-infra (docker-compose/nginx/package.json).
- **`testare.md`** — checklist-ul live §3 „Analytics — Umami" (infra +
  tracking + Admin + securitate) scos; rândul din §1.5 Admin panel scos.
  Rândurile din tabelul istoric de audit (ex. „gating Umami") lăsate
  neatinse — sunt înregistrări punctuale ale unei verificări trecute, nu
  instrucțiuni de test curente.
- **`server.md`** — cele 2 mențiuni Umami din planificarea de migrare pe
  serverul nou scoase.

Rollback infra: [`rollback/60-eliminare-analytics/README.md`](../rollback/60-eliminare-analytics/README.md)
(secțiunea „Infra").

## §65 Desecurizare Redis/Postgres + CORS localhost, pregătire transfer proiect

Proiectul se predă mai departe (owner: „proiectul va înceta aici și îl voi
transfera") — cerere explicită: nimic „locked" pentru noul owner.

- **Redis** (`medusa-redis`): container recreat FĂRĂ `--requirepass`/
  `--protected-mode`, reataşat la volumul de date existent (fără pierdere de
  date — cache/sesiuni oricum efemere). `backend/.env` → `REDIS_URL=redis://localhost:6379`.
- **Postgres** (`medusa-postgres`): NU a fost recreat (date reale de business).
  `pg_hba.conf` editat live în container (`scram-sha-256` → `trust` pe regulile
  TCP 127.0.0.1/::1) + `SELECT pg_reload_conf();` — zero downtime, zero risc
  date. `backend/.env` → `DATABASE_URL=postgres://postgres@localhost/medusa-b2b`.
- Ambele containere rămân legate DOAR pe `127.0.0.1` — nu s-au deschis porturi
  în rețea, doar s-a eliminat cerința de parolă pentru conexiuni locale.
- **CORS**: `STORE_CORS`/`ADMIN_CORS`/`AUTH_CORS` din `backend/.env` — readăugate
  aditiv originile `localhost` (8000/9000/5173, `www.localhost`/`panel.localhost`)
  lângă domeniul de producție (recuperate din `rollback/36-cors-cleanup-prod/`,
  fără `docs.medusajs.com` care nu mai e necesar). Site-ul merge acum și local.
- **`docker-compose.yml`** (nginx/Umami/MeiliSearch) **neatins** — bind-urile rămân
  pe `127.0.0.1`, parolele lor (`MEILI_MASTER_KEY`, `UMAMI_APP_SECRET`,
  `UMAMI_DB_PASSWORD`) rămân neschimbate, doar documentate.
- **`TRANSFER.md`** (nou, rădăcină) — ghid pentru noul owner: toate secretele
  rămase, starea Redis/Postgres fără parolă, instrucțiuni `docker save`/`load`
  pentru imagini (toate publice, fără `Dockerfile` custom în repo) + backup
  real de volum/`pg_dump` pentru date.

Rollback: [`rollback/61-desecurizare-transfer/README.md`](../rollback/61-desecurizare-transfer/README.md).
