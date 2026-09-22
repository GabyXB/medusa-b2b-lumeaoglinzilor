# Instalare și rulare (dezvoltare locală)

Acest ghid acoperă instalarea și pornirea proiectului pe o mașină locală
(Windows + Docker Desktop, configurația reală din acest repo — nu setup-ul
generic pentru Railway descris în `README.md` de la rădăcină). E scris ca
să poată fi urmat fie manual, fie delegat unui agent AI (Claude Code, vezi
§3).

> Referință tehnică complementară (engleză, mai detaliată pe variabile de
> mediu): `docs/setup.md`. Comenzile exacte, verbatim, sunt și în
> `comenzi.md` de la rădăcina proiectului — acest document le explică în
> ordine, ca flux complet de la zero.

## Notă importantă: ce NU mai există în proiect

Brief-urile mai vechi ale proiectului presupun integrare cu un procesator
de plăți (Netopia / EuPlătesc / PayU). **Nu mai există** — a fost eliminată
deliberat (`documentatie/36-eliminare-payu.md`). Checkout-ul actual e doar
ramburs / numerar la livrare (`pp_system_default`). Folderul `payu_docs/`
de la rădăcină e istoric, nu documentație activă. La fel, analytics-ul
Umami a fost eliminat (`documentatie/38-eliminare-analytics-umami.md`).
Câteva variabile legate de Stripe/PayPal/Umami mai apar în codul
storefront-ului (`NEXT_PUBLIC_STRIPE_KEY`, `NEXT_PUBLIC_PAYPAL_CLIENT_ID`,
`NEXT_PUBLIC_UMAMI_SRC` etc.) — sunt cod mort, nu le configura, nu au efect.

## 0. Auditul variabilelor de mediu (rezultat)

Codul a fost comparat cu `backend/.env.template` și `storefront/.env.template`:

- **Lipseau din `backend/.env.template`** (au fost adăugate, comentate, cu
  explicație): `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID` (alerte
  operaționale opționale, `src/lib/telegram-alert.ts`) și variabilele
  legacy `MINIO_*` (fallback pentru storage S3, `src/lib/storage-config.ts`,
  folosite doar dacă `S3_*` nu sunt setate).
- **`storefront/.env.template`** — nu lipsește nimic real; variabilele
  Stripe/PayPal/Umami din cod sunt cod mort (vezi mai sus), nu au fost
  adăugate ca să nu sugereze un pas de configurare care nu face nimic.
- Niciun `.env` cu valori reale nu e urmărit în git — proiectul **nu are
  deloc `.git`** (nici la rădăcină, nici mai sus), deci nu există risc de
  secret comis din greșeală de verificat aici.

## 1. Cerințe preliminare

| Unealtă | Versiune / notă |
|---|---|
| Node.js | `>=20` (`backend/package.json` → `engines.node`) |
| pnpm | `10.13.1` (`backend/package.json` → `packageManager`) — `corepack enable` îl instalează automat |
| Docker Desktop | pentru Postgres, Redis (containere separate, gestionate manual) + infra opțională (`docker-compose.yml`: nginx, Meilisearch) |
| PostgreSQL | orice versiune recentă, accesibilă prin `DATABASE_URL` (aici: container Docker local) |

Nu există `package.json` la rădăcina care să instaleze dependințe — backend
și storefront sunt două proiecte pnpm independente (root `package.json`
conține doar scripturi de conveniență: `soft-restart`/`hard-restart`,
`nginx:*`, `meili:*`).

### Conturi/chei necesare înainte de start

Toate sunt **opționale** — backend-ul pornește fără ele, doar funcționalitatea
aferentă rămâne dezactivată:

| Ce | Pentru ce | Obligatoriu la boot? |
|---|---|---|
| Cont Gmail (cu 2FA + App Password) sau Brevo (SMTP relay) | Email cod verificare la register + resetare parolă (`SMTP_*`) | Nu — fără ele, ambele fluxuri eșuează silențios |
| Google Cloud Console — OAuth Client (Web) | Login "Continuă cu Google" (`GOOGLE_CLIENT_ID`/`_SECRET`/`_CALLBACK_URL`) | Nu — fără ambele, rămâne email/parolă |
| Colete Online (sandbox staging) | Livrare AWB (`COLETE_ONLINE_*`) | Nu |
| Bot Telegram (@BotFather) | Alerte operaționale (`TELEGRAM_BOT_TOKEN`/`_CHAT_ID`) | Nu |
| ~~Netopia / EuPlătesc / PayU~~ | ~~Plăți~~ | **Nu se aplică — integrarea a fost eliminată din proiect** |

### Variabile de mediu — listă completă

Sursa de adevăr e `backend/.env.template` și `storefront/.env.template`
(comentate în cod, cu explicații). Rezumat pe categorii:

**Backend — obligatorii la boot** (fail-fast în `src/lib/assert-env.ts`,
rulat din `medusa-config.ts`; procesul refuză să pornească dacă lipsesc,
dacă `JWT_SECRET`/`COOKIE_SECRET` au sub 32 caractere, sunt o valoare demo
precum `supersecret`, sau sunt identice între ele):

- `DATABASE_URL` — connection string Postgres
- `JWT_SECRET`, `COOKIE_SECRET` — secrete de semnare (generare: `node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"`)
- `STORE_CORS`, `ADMIN_CORS`, `AUTH_CORS` — origini permise (storefront / Admin / callback-uri auth)

**Backend — necesare pentru un dev setup funcțional (nu fail-fast):**

- `BACKEND_URL` — `http://localhost:9000` în dev
- `REDIS_URL` — fără el, event bus/cache/workflow engine rulează in-memory (ok în dev, nu în producție)
- `STOREFRONT_URL` — folosit la construirea linkurilor din email
- `STORAGE_DRIVER` — `local` (implicit) sau `s3`
- `LOCAL_UPLOAD_DIR` — cale absolută pt. upload-uri locale (recomandat: `backend/static`)

**Backend — opționale, pe categorii** (toate comentate implicit în template):

- *Storage S3* — `S3_FILE_URL`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_REGION`, `S3_BUCKET`, `S3_ENDPOINT`, `S3_FORCE_PATH_STYLE`, `S3_ACL` (+ fallback legacy `MINIO_ENDPOINT`/`MINIO_ACCESS_KEY`/`MINIO_SECRET_KEY`/`MINIO_BUCKET`)
- *Google OAuth* — `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`
- *Email/SMTP* — `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `SMTP_FROM_NAME`
- *Facturare* — `INVOICE_NUMBER_FORMAT`, `INVOICE_PRICES_INCLUDE_VAT`, `INVOICE_ISSUER_*` (NAME/CUI/REG_COM/ADDRESS/JUDET_CODE/LOCALITATE/IBAN/BANK/PHONE/EMAIL), `INVOICE_SERIES`, `INVOICE_VAT_RATE`, `INVOICE_PAYMENT_METHOD_LABEL`, `INVOICE_FILE_DIR` — detalii: `docs/invoicing.md`
- *Căutare (Meilisearch)* — `MEILISEARCH_HOST`, `MEILISEARCH_API_KEY` (= `MEILI_MASTER_KEY` din `.env` rădăcină), `MEILISEARCH_PRODUCT_INDEX`
- *Colete Online (AWB)* — `COLETE_ONLINE_CLIENT_ID`, `COLETE_ONLINE_CLIENT_SECRET`, `COLETE_ONLINE_ENV` + `COLETE_ONLINE_SENDER_*` (NAME/PHONE/COMPANY/EMAIL/COUNTY/CITY/STREET/NUMBER/POSTAL_CODE) — detalii: `docs/fulfillment-colete-online.md`
- *Alerte* — `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`

**Root `.env`** (citit de `docker compose`, nu de backend/storefront direct):

- `MEILI_MASTER_KEY` — trebuie să aibă aceeași valoare ca `MEILISEARCH_API_KEY` din `backend/.env`

**Storefront `.env`:**

- `NEXT_PUBLIC_MEDUSA_BACKEND_URL` — URL-ul backend-ului
- `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` — cheia publishable a store-ului (vezi §2.4)
- `NEXT_PUBLIC_GOOGLE_LOGIN_ENABLED` — `true` doar după ce Google OAuth e configurat în backend
- `NEXT_PUBLIC_BASE_URL`, `NEXT_PUBLIC_DEFAULT_REGION`, `REVALIDATE_SECRET`, `NEXT_PUBLIC_STORE_NAME`
- opțional: `NEXT_PUBLIC_MEDIA_HOSTNAME` (sau legacy `NEXT_PUBLIC_MINIO_ENDPOINT`)

## 2. Mod Manual

### 2.1 Clonare și instalare dependințe

```bash
cd backend && pnpm install
cd ../storefront && pnpm install
```

### 2.2 Servicii Docker — Postgres și Redis

Rulează ca **containere separate**, gestionate manual (nu în
`docker-compose.yml`, ca să nu li se atingă volumul de date la restart-uri
de nginx/Meilisearch):

```bash
# Postgres (dacă nu există deja containerul, vezi comenzi.md pt. crearea
# de la zero — NU rula un `docker run` simplu, reintroduce trust fără parolă)
docker start medusa-postgres
docker exec medusa-postgres pg_isready -U postgres   # verificare: "accepting connections"

# Redis
docker start medusa-redis
# dacă nu există încă: docker run -d --name medusa-redis -p 127.0.0.1:6379:6379 \
#   redis:7-alpine redis-server --requirepass "<parolă>" --protected-mode yes
docker exec medusa-redis redis-cli -a "<parolă din backend/.env REDIS_URL>" ping   # verificare: PONG
```

Ambele sunt legate doar pe `127.0.0.1` (fix de securitate 2026-09-12 — nu
mai sunt expuse public).

### 2.3 Configurare `.env`

**Dacă proiectul vine printr-un `.zip` de transfer** (nu `git clone` pe
curat) și arhiva include deja `backend/.env` și `storefront/.env`
completate (alături de imaginile Docker salvate) — sari peste `cp`/generare
de secrete de mai jos. Pune fișierele primite direct la `backend/.env` și
`storefront/.env`, apoi verifică doar valorile care depind de mașina nouă
(`DATABASE_URL`, `REDIS_URL`, porturi Docker — dacă diferă de configurația
originală) și treci la §2.4.

Altfel, pornind de la template-urile goale:

```bash
cp backend/.env.template backend/.env
cp storefront/.env.template storefront/.env
```

Completează în `backend/.env`:
1. **Obligatorii** — `DATABASE_URL` (spre containerul Postgres de mai sus),
   `JWT_SECRET`/`COOKIE_SECRET` (generate cu comanda din §1, distincte
   între ele), `STORE_CORS`/`ADMIN_CORS`/`AUTH_CORS` (valorile din template
   merg ca atare pentru dev local pe `localhost`).
2. **Opționale** — completează doar ce ai nevoie (SMTP, Google OAuth,
   Meilisearch etc. — vezi lista din §1); restul rămân necompletate.

În `storefront/.env`: `NEXT_PUBLIC_MEDUSA_BACKEND_URL` (implicit
`http://localhost:9000` e corect pentru dev local). `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY`
o obții din Admin **după** primul boot al backend-ului (Settings → API Key
Management → Publishable API Keys) — deci pasul 2.5 (pornire backend) e
necesar înainte de a o putea completa.

### 2.4 Migrații și user admin

```bash
cd backend
pnpm medusa db:migrate          # alias: pnpm seed
pnpm medusa user -e admin@test.com -p supersecret   # user admin pentru /app (schimbă parola în producție!)
```

### 2.5 Pornire backend și storefront

Două terminale separate:

```bash
cd backend && pnpm dev       # medusa develop — http://localhost:9000 (API + Admin la /app)
cd storefront && pnpm dev    # await-backend, apoi launch-storefront dev — http://localhost:8000
```

Storefront-ul așteaptă (`await-backend`) ca backend-ul să răspundă înainte
să pornească — pornește backend-ul primul, sau acceptă așteptarea scurtă.

### 2.6 Infrastructură opțională (nginx + Meilisearch)

Pentru un singur punct de intrare (`www.localhost` / `panel.localhost`) în
loc de porturile directe:

```bash
# o singură dată: adaugă în C:\Windows\System32\drivers\etc\hosts (Notepad ca Admin)
#   127.0.0.1 www.localhost panel.localhost

pnpm nginx:up      # pornește proxy-ul (container medusa-nginx, imagine nginx:1.27-alpine)
pnpm meili:up       # pornește Meilisearch (imagine getmeili/meilisearch:v1.12), pt. căutare produse
```

Fără Meilisearch, storefront-ul cade automat pe fallback-ul de căutare din
Postgres (fără typo-tolerance, sensibil la diacritice) — nu e obligatoriu.

### 2.7 Verificare că totul funcționează

- Backend health: `curl http://localhost:9000/health` → răspuns gol cu status 200
- Admin panel: `http://localhost:9000/app` (login cu user-ul din §2.4)
- Storefront: `http://localhost:8000`
- Prin nginx (dacă activat): `http://www.localhost` și `http://panel.localhost/app`
- Postgres: `docker exec medusa-postgres pg_isready -U postgres`
- Redis: `docker exec medusa-redis redis-cli -a "<parolă>" ping` → `PONG`

### 2.8 Oprire / curățare

```bash
pnpm nginx:down      # oprește TOATE containerele din docker-compose.yml (nginx + meilisearch)
docker stop medusa-postgres medusa-redis   # opresc containerele fără să șteargă volumele
```

Pentru oprirea/repornirea backend-ului și storefront-ului (rulate direct pe
host, nu în Docker) există scripturi de conveniență din rădăcina
proiectului — vezi `comenzi.md` secțiunea "Restart: soft vs. hard"
(`pnpm soft-restart`, `pnpm hard-restart`).

### 2.9 Troubleshooting

| Simptom | Cauză probabilă | Rezolvare |
|---|---|---|
| Backend refuză să pornească, eroare "Variabile obligatorii lipsă" | Lipsește una din `DATABASE_URL`/`JWT_SECRET`/`COOKIE_SECRET`/`STORE_CORS`/`ADMIN_CORS`/`AUTH_CORS` | Completează în `backend/.env` |
| Eroare "folosește o valoare demo" | `JWT_SECRET`/`COOKIE_SECRET` au rămas pe placeholder-ul din template | Generează valori reale (comanda din §1), distincte între ele, ≥32 caractere |
| Storefront rămâne blocat la pornire | Backend-ul nu răspunde încă (script `await-backend`) | Așteaptă, sau verifică `curl http://localhost:9000/health` |
| Email verificare/resetare parolă nu ajunge, fără eroare vizibilă | Lipsește una din variabilele `SMTP_*` — flux eșuează silențios | Completează toate cele 6 variabile SMTP în `backend/.env` |
| "Continuă cu Google" nu apare | `NEXT_PUBLIC_GOOGLE_LOGIN_ENABLED=false` sau `GOOGLE_CLIENT_ID`/`_SECRET` lipsă | Configurează ambele în backend + pune `true` în storefront |
| Căutare produse fără typo-tolerance / sensibilă la diacritice | `MEILISEARCH_HOST`/`_API_KEY` necompletate → fallback Postgres | Normal fără Meilisearch; pornește-l cu `pnpm meili:up` dacă îl vrei |
| Erori "jest worker encountered N child process exceptions" în storefront | Cache `.next` corupt | `rm -rf storefront/.next`, repornește `pnpm dev` (sau `pnpm hard-restart`) |
| Postgres/Redis containere pornesc pe `0.0.0.0` fără parolă | Container recreat greșit de la zero | NU folosi `docker run` simplu — vezi `comenzi.md` pt. procedura corectă (port doar pe `127.0.0.1` + parolă) |

## 3. Mod Claude (AI-assisted)

Prompt gata de copiat pentru Claude Code, pornind dintr-un checkout curat:

```
Vreau să pornești mediul de dezvoltare local pentru acest proiect
(backend Medusa + storefront Next.js). Urmează docs/instalare-si-rulare.md
§2 ca sursă de adevăr. Concret:

1. Verifică Docker Desktop e pornit (`docker info`). Dacă nu e pornit,
   oprește-te și spune-mi să-l pornesc manual - nu poți face asta automat.
2. Verifică dacă backend/.env și storefront/.env există.
   - Dacă există deja (ex. proiect primit printr-un .zip de transfer cu
     .env-urile incluse, deja completate) - NU le suprascrie, NU le
     regenera. Doar treci la verificarea de mai jos.
   - Dacă lipsesc, copiază-le din backend/.env.template și
     storefront/.env.template.
   - NU completa tu valorile secrete (JWT_SECRET, COOKIE_SECRET, parole
     Postgres/Redis, chei SMTP etc.) - astea le pun eu manual. Poți genera
     JWT_SECRET/COOKIE_SECRET cu comanda din §1 dacă lipsesc, DAR nu-mi
     afișa valorile generate în output, doar confirmă că le-ai scris în
     fișier.
   - Verifică dacă toate variabilele OBLIGATORII (§1: DATABASE_URL,
     JWT_SECRET, COOKIE_SECRET, STORE_CORS, ADMIN_CORS, AUTH_CORS) au o
     valoare completată (nu goală, nu placeholder-ul din template) - fără
     să-mi arăți valorile lor, doar spune-mi care lipsesc dacă lipsesc.
3. Pornește containerele Postgres și Redis (`docker start medusa-postgres
   medusa-redis`) și verifică-le (`pg_isready`, `redis-cli ping`).
4. Rulează migrațiile: `cd backend && pnpm medusa db:migrate`.
5. Pornește backend-ul (`pnpm dev` în backend/) și storefront-ul (`pnpm dev`
   în storefront/) - în background sau în terminale separate.
6. După pornire, verifică: `curl http://localhost:9000/health` (backend) și
   că http://localhost:8000 răspunde (storefront).
7. Raportează-mi: ce ai pornit, pe ce porturi, ce verificări au trecut, și
   orice variabilă obligatorie lipsă găsită la pasul 2.

Nu instala Docker Desktop dacă lipsește - doar spune-mi. Nu crea un user
admin nou dacă unul există deja.
```

### Ce trebuie făcut manual, înainte

- **Pornirea Docker Desktop** — Claude Code nu poate porni o aplicație GUI
  Windows din afara ei.
- **Completarea valorilor reale/secrete** în `.env` (parole DB, chei SMTP,
  Google OAuth, Colete Online, Telegram etc.) — Claude nu are acces la
  aceste secrete și nu ar trebui să le vadă/genereze pe cele care necesită
  un cont extern real.
- **Crearea conturilor externe** (Gmail App Password, Google Cloud OAuth
  Client, cont Colete Online sandbox, bot Telegram) — presupun interacțiune
  cu interfețe web/2FA pe care agentul nu le poate parcurge.
- **Editarea `C:\Windows\System32\drivers\etc\hosts`** (necesară doar dacă
  vrei nginx cu `www.localhost`/`panel.localhost`) — necesită drepturi de
  Administrator; nu cere agentului să o facă fără să confirmi explicit.

### Limite explicite

Claude Code **nu poate**:
- Porni sau instala Docker Desktop (aplicație GUI).
- Obține valori reale de secrete/chei API de la providerii externi — doar
  le poate plasa în `.env` dacă tu i le dai deja.
- Confirma că un flux extern (email SMTP, callback Google OAuth, AWB
  Colete Online) funcționează end-to-end fără credențiale reale valide.
- Recrea containerele Postgres/Redis "de la zero" în siguranță fără
  supraveghere — pasul implică setarea manuală a parolei și
  `pg_hba.conf`/`--requirepass` (vezi `comenzi.md`); nu-i cere asta fără
  să revizuiești ce face.

# Project Documentation

Technical documentation for this repo's custom engineering — the B2B modules, external
integrations, and workflows built on top of the Medusa B2B Starter, beyond what's already
covered by the top-level `README.md` (Railway deployment) and `CLAUDE.md` (agent/process
rules). Written for a developer joining the project who needs to understand what exists,
why, and how to work with it.

This documents the custom layer only — day-to-day process (`documentatie/`, `rollback/`,
`securitate/`, `tasks/`, in Romanian) stays where it is; see `docs/setup.md` for pointers.

## Contents

| Doc | Covers |
|---|---|
| [architecture.md](architecture.md) | Backend/storefront split, module pattern, module links, workflows/hooks, folder structure, storage & Redis toggles |
| [decisions.md](decisions.md) | ADRs — module links vs FKs, Colete Online, the e-Factura/SAGA history, PayU removal, custom SMTP/email-code providers, Google OAuth restriction |
| [b2b-modules.md](b2b-modules.md) | `company`, `approval`, `quote`, `contact-info`, `legal-page` — the core B2B domain modules |
| [fulfillment-colete-online.md](fulfillment-colete-online.md) | The `colete-online` courier-aggregator fulfillment provider — client, AWB lifecycle, known limitations (staging-only, no cancel) |
| [invoicing.md](invoicing.md) | The `invoice` module — PDF generation, race-free sequential numbering, and the removed SAGA export (what's still here vs what was deleted) |
| [fx-rate.md](fx-rate.md) | The `fx-rate` module — BNR rate fetching, markup, rounding, in-memory cache caveats |
| [auth-and-notifications.md](auth-and-notifications.md) | `email-code-verification`, Google OAuth, `smtp-notifications`, `search` (Meilisearch + Postgres fallback) |
| [workflows.md](workflows.md) | Custom workflow catalogue by domain, plus a full walkthrough of `validate-cart-completion` (approval gate + spending-limit check) |
| [api-reference.md](api-reference.md) + [openapi.yaml](openapi.yaml) | Every custom admin/store route: auth, params, request/response examples, and a machine-readable OpenAPI 3.0 spec |
| [setup.md](setup.md) | Local dev setup: prerequisites, env vars (names/purpose only, no secrets), running both services, testing each integration in dev, test suites |

## What this project does *not* have

Worth stating plainly, since the shape of a Medusa B2B store makes these easy to assume:

- **No card payment provider.** PayU was built, then fully removed by owner request
  (`documentatie/36`). Checkout only supports cash-on-delivery (`pp_system_default`).
- **No direct ANAF/SPV e-Factura integration**, and none is planned in this repo — see
  `decisions.md` ADR-3. Electronic invoicing is meant to happen via the accountant's SAGA
  software, not this codebase; the SAGA export step that would feed SAGA was itself removed
  (`documentatie/37`) and would need to be rebuilt before that pipeline works end to end.
- **No per-courier (Fan Courier/Cargus/Sameday) integrations** — one aggregator, Colete
  Online, and its production API path isn't implemented yet (staging only).

## Maintaining these docs

These files describe code, not process — update the relevant file(s) when the module,
route, or workflow they describe changes. This is separate from (and doesn't replace) this
repo's `documentatie/` + `rollback/` requirement in `CLAUDE.md` for tracking *why* a change
was made; `docs/` is the standing reference for *what exists now*.
