Continuare din `19-hardening-securitate.md` (§31). Context/proces/rollback generic:
vezi capul acelui fișier.

---

## 31.5 — Faza 4: Legal & GDPR (2026-09-10)

**Verificare infra (fără modificări).** Modulul `legal-page` (task 05/18) e complet:
model + migrație + workflow `upsertLegalPageWorkflow`, API `GET/POST /admin/legal-pages`
(auth `user`) + `GET /store/legal-pages/:handle` (public, doar `is_published`), Admin UI
„Pagini legale" (editor Markdown RO/EN + toggle publicare). 3 pagini seed-uite
(`terms`, `gdpr`, `cookies`, toate `is_published:true`). Rute storefront
`/terms-of-sale`→terms, `/privacy-policy`→gdpr, `/cookie-policy`→cookies, randate cu
`react-markdown` fără `rehype-raw`. Banner cookie (`mo_cookie_consent`) + `/cookie-settings`
+ gating server-side al `<UmamiScript>` în `layout.tsx`. Linkuri: footer (5) + checkbox
obligatoriu în checkout (`review/index.tsx`, linkuri terms + privacy).
**Conținutul paginilor e placeholder** — de completat de owner/jurist din Admin.

**Documente noi (draft Claude):**
- `securitate/11-registru-prelucrari-gdpr.md` — registrul art. 30 (8 activități de
  prelucrare, temei art. 6, destinatari, retenție, proceduri drepturi persoane vizate).
- `securitate/12-notificare-bresa-anspdcp.md` — procedură art. 33–34 (72h), registru
  intern de breșe, template notificare ANSPDCP + template informare persoane vizate.
- `securitate/13-sub-imputerniciti.md` — tabel art. 28 (SMTP, Colete Online, Cloudflare,
  PSP viitor, Google, hosting, contabil, S3) + text pentru §4 din pagina GDPR.
Toate au câmpuri `[DE COMPLETAT]` pentru datele reale ale societății/furnizorilor.

**Cod (Faza 4-E).** Checkbox-ul obligatoriu de la înregistrare
(`storefront/src/modules/account/components/register/index.tsx`) afișa
`t("agreeToTerms")` ca text simplu, fără linkuri (spre deosebire de checkout). Fix:
`t.rich("agreeToTerms", { terms, privacy })` cu `LocalizedClientLink` către
`/terms-of-sale` + `/privacy-policy` (`target="_blank"`); cheile din
`messages/{ro,en}/account.json` primesc `<terms>`/`<privacy>`. Logica de validare
(`termsAccepted`) neatinsă. `tsc` curat. Rollback: `rollback/sec-4e-register-legal-links/`.

**Rămâne (owner, blocant GO — Bloc B în `planificare_2.md`, `task_owner/01`):** conținut
legal real în cele 3 pagini; completarea câmpurilor `[DE COMPLETAT]` din `securitate/11–13`;
semnarea DPA-urilor.

---

## 31.9 — Bloc A (`planificare_2.md`) — COMPLET 2026-09-12

Continuarea securității după Faza 1–3 (`19-hardening-securitate.md`,
`20-hardening-faza3-idor-aprobari.md`, `21-hardening-faza3-validare-audit.md`).
Detalii complete per item în `rollback/19-hardening-a3-a5-a4-a1.md` (A.3/A.4/A.5/A.1-storefront),
`rollback/20-nginx-cloudflared-a2.md` (A.2), `rollback/23-csp-admin-a1.md`
(A.1-Admin, ultima bucată).

- **A.3** — plafon `limit=100` pe 5 rute `createFindParams()` (quotes,
  approvals, free-shipping) via `cappedFindParams()` nou.
- **A.4** — spending limit: lipsea `orders` din query (cumul mereu 0) — fixat;
  race condition rezolvată cu `pg_advisory_xact_lock`; erorile tipate
  `MedusaError`.
- **A.5** — `company.logo_url` validat ca URL `http(s)` (era string liber).
- **A.2** — nginx: port `127.0.0.1:80` (Cloudflare Tunnel), HSTS +
  Permissions-Policy activate, split `api.`/`panel.` pentru Cloudflare Access
  (C.2). `infra/cloudflared/` pregătit pentru owner.
- **A.1** — CSP `Report-Only`: storefront (`next.config.js`, origini din env,
  are nevoie de `unsafe-inline` pe scripturi — bootstrap Next) + **Admin**
  (`infra/nginx/snippets/csp-admin.conf`, **strict**, fără
  `unsafe-inline`/`unsafe-eval` — bundle Vite verificat static, fără
  scripturi/stiluri inline). Colectoare separate:
  `storefront/src/app/api/csp-report/route.ts` și
  `backend/src/api/admin-csp-report/route.ts`. Verificat live în Chrome
  (login + navigare Admin) — dashboard funcțional 100%, singurele violări
  raportate vin din Vite DEV (`pnpm dev`), absente din build-ul de producție.

**Bloc A e acum complet.** Următorul pas pe CSP, pentru ambele (storefront +
Admin): ~1 săptămână `Report-Only` cu `pnpm build && pnpm start` pe domeniul
real, apoi enforce (E.4). Restul Bloc A nu mai are follow-up.

---

## 31.10 — Bloc C, secțiunile D/E (`securitate/10-owner-ops-checklist.md`) — 2026-09-12

Continuare a Bloc C după `20-nginx-cloudflared-a2.md` (A.2) — vezi `ramas.md`
„CONTINUARE" pentru harta completă a Bloc C. Detalii + comenzi exacte în
`rollback/24-postgres-timeouts-redis-maxmemory.md`.

- **D (Postgres):** `statement_timeout=30s` + `idle_in_transaction_session_timeout=60s`
  via `ALTER SYSTEM` (fără restart). `listen_addresses=localhost` sărit intenționat —
  ar rupe forward-ul de port Docker; izolarea e deja la nivel Docker (fix #21). User
  non-superuser sărit — decizie owner, se păstrează `postgres` superuser.
- **E (Redis):** container `medusa-redis` recreat cu `--maxmemory 512mb
  --maxmemory-policy allkeys-lru` (volum + parolă existente reatașate). Valoare
  specifică PC-ului curent (16GB RAM) — de recalculat la migrare, vezi `server.md`
  la rădăcină.
- **Decizie owner (2026-09-12):** restul secțiunii C (Windows Firewall, RDP, SMBv1,
  router) **sărit pe acest PC** — e doar un PC de dezvoltare temporar, supravegheat
  constant; se reia integral pe PC-ul de producție la migrare (`server.md`).

---

## 31.11 — Bloc C, secțiunea G (Cloudflare Access) — 2026-09-12

Detalii + comenzi API în `rollback/25-cloudflare-access-panel-g.md`. Owner crease deja
aplicația Access `panel` (domeniu `panel.lumeaoglinzilor.com/app`, policy allow pe email,
session 12h) direct din Zero Trust dashboard, folosind split-ul `api.`/`panel.` din A.2.
Problemă găsită: contul Zero Trust nou vine implicit doar cu identity provider `type:
"cloudflare"` (login cu cont Cloudflare real) — nu „One-Time PIN" — de-asta accesarea
`panel.*` redirecționa la `dash.cloudflare.com/login` în loc de un formular simplu de
email.

**Fix (via Cloudflare API, token temporar owner, revocat imediat după):**
- Creat identity provider `onetimepin` (`POST /access/identity_providers`).
- Actualizat `allowed_idps` al aplicației `panel` de la provider-ul `cloudflare` la
  `onetimepin` (`PUT /access/apps/{id}`) — restul configurației (policy, session
  duration) neschimbat.

Verificat live: `panel.lumeaoglinzilor.com/app` → ecran Cloudflare Access „Log in to
panel" (email + cod) → cod primit → login Medusa normal. Secțiunea G e completă.

---

## 31.12 — Rate limiting edge pe `/auth/*` (securitate §02 §3) — 2026-09-12

Detalii + toate erorile API întâlnite în `rollback/26-cloudflare-rate-limiting-auth.md`.
Regulă de Rate Limiting Cloudflare pe zonă, creată prin API: `/auth/*`
(`api.lumeaoglinzilor.com`) → ~2 req/10s/IP → `block`. Constrângeri descoperite pe planul
**Free**: o singură regulă activă pe zonă (nu 3, cum era recomandarea inițială din
`securitate/02-rate-limiting-validare.md`), `period` și `mitigation_timeout` fixate la
10 secunde (nu configurabile la 60s/600s). Cu un singur slot disponibil, s-a protejat
`/auth/*` (risc preluare cont prin brute-force) — `/checkout`, `/store/carts/*/complete`
și limita globală rămân neacoperite la Cloudflare, planul principal de apărare pentru
ele rămâne E.1 (middleware `rate-limiter-flexible` pe Redis, P1, neimplementat încă).

---

## 31.13 — Backup criptat + restore de test (securitate §10 H) — 2026-09-12

Detalii complete în `rollback/27-backup-encrypted-h.md`. Instalat `age` (winget), generată
pereche de chei (privată în `C:\Users\<USER>\.backup-keys\`, în afara repo-ului, permisiuni
restrânse). Script nou `infra/backup/backup.ps1`: `pg_dump` (`medusa-b2b`) +
`backend/static/` + `facturi/` + `backend/.env` → `.zip` → criptat cu `age` → retenție 7
zile. `infra/backup/README.md` — restore + activare Task Scheduler.

Task Scheduler `MedusaB2B-DailyBackup` creat (zilnic 03:00) dar **dezactivat** — decizie
owner explicită („creează-l, nu-l activa"), pentru că PC-ul are doar date de test acum.

**Restore de test verificat live:** backup decriptat, dezarhivat, SQL restaurat într-o
bază Postgres separată (`medusa_restore_test`, ștearsă după) — 19 produse regăsite,
coerent cu baza reală. Cerința explicită din checklist („un restore de test") e bifată.
Rămân neatinse: offsite/copie offline, process manager + uptime monitoring (rest
secțiunea H/8.8).

---

## 31.14 — Alerte minime pe Telegram (securitate §10 I) — 2026-09-12

Detalii în `rollback/28-alerte-telegram-i.md`. Canal ales: **Telegram** (bot oficial via
@BotFather) — WhatsApp (CallMeBot, serviciu neoficial) respins de owner. Scop redus: doar
**backup eșuat** + **cont admin nou creat**, din cele 5 alerte P0 din checklist — restul
(„proces down", „brute-force login") amânate, depind de PM2 (sărit la H) și middleware
rate-limiting (E.1, P1), niciunul implementat încă.

Cod nou: `backend/src/lib/telegram-alert.ts` (helper, no-op silențios fără
`TELEGRAM_BOT_TOKEN`/`TELEGRAM_CHAT_ID`), `backend/src/subscribers/user-created-alert.ts`
(pe `user.created`, tipar identic `user-deleted.ts` deja existent). `infra/backup/backup.ps1`
extins cu `Send-TelegramAlert` în blocul `catch`.

**Verificat live:** alertă „Backup EȘUAT" primită pe Telegram la un test cu eșec real de
`pg_dump` (container greșit intenționat, script temporar, șters după). Alerta de admin nou
creat: doar `tsc --noEmit` curat + tipar dovedit — netestat live intenționat (nu s-a creat
un admin de test ca să nu genereze zgomot).
