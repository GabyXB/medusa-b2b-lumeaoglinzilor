> Parte din planul de securitate. Index complet: `securitate/README.md`.
> Arhiva monolitică originală: `old_SECURITATE.md`.

## 5. Application security — Backend (Medusa)

### 5.1 Secrete cu fallback periculos
**Stare:** `medusa-config.ts` L19–20:
```ts
jwtSecret: process.env.JWT_SECRET || "supersecret",
cookieSecret: process.env.COOKIE_SECRET || "supersecret",
```
`backend/.env.template` livrează literal `JWT_SECRET=supersecret` / `COOKIE_SECRET=supersecret`.

**Risc:** dacă `.env` de producție nu setează aceste valori (sau se copiază template-ul ca-atare),
oricine cunoaște valoarea publică `"supersecret"` poate **forja JWT-uri valide** (preluare cont
admin) și semna cookies. Aceasta e o breșă totală.

**Recomandare (P0):**
- Elimină fallback-urile — la lipsa variabilei, procesul trebuie să **refuze pornirea** (fail fast). Un check în `check-env-variables` echivalent și pentru backend.
- Generează secrete de min. 64 caractere aleatoare: `openssl rand -base64 48` (sau `node -e "console.log(crypto.randomBytes(48).toString('base64'))"`).
- `JWT_SECRET` ≠ `COOKIE_SECRET` (valori distincte).
- Documentează în `.env.template` cu comentariu explicit „NU folosi valoarea asta" + placeholder evident (`__GENERATE_ME__`).
- **Efort:** 0.5 zi (+ coordonare: schimbarea invalidează sesiunile existente — de făcut la deploy).

### 5.2 CORS
**Stare:** `storeCors` / `adminCors` / `authCors` din env; `.env.template` conține
`https://docs.medusajs.com` și `localhost` — valori demo. **Update task 10:** `AUTH_CORS`
include acum și originea storefront (`http://localhost:8000`) — necesară pentru apelul
browser către `/auth/customer/google/callback` din fluxul de login Google. `docs.medusajs.com`
rămâne de scos în prod (vezi mai jos).

**Risc:** CORS prea permisiv (`*` sau domenii străine) → site terț poate face cereri autentificate
cu cookie-urile utilizatorului (dacă `credentials: include`). `docs.medusajs.com` în allowlist de
prod = greșeală de copy-paste tipică.

**Recomandare (P0):**
- Prod: doar domeniul real al storefrontului în `STORE_CORS`, doar domeniul Admin în `ADMIN_CORS`/`AUTH_CORS`. Fără `localhost`, fără `docs.medusajs.com`.
- Fără wildcard. Fără `null` origin.
- Verifică că răspunsul **nu** trimite `Access-Control-Allow-Origin: *` împreună cu `Allow-Credentials: true` (combinație interzisă, dar de confirmat).
- **Efort:** 0.25 zi.

### 5.3 Bug în `ensure-role.ts` — bypass de autorizare
**Stare:** `src/api/middlewares/ensure-role.ts`:
```ts
if (company?.employees?.length === 0) {
  return next();               // ← bypass dacă firma n-are angajați SAU nu e găsită
}
// ...
if (providerIdentity.user_metadata?.role === role) { return next(); }
```
Două probleme:
1. **Fail open:** dacă `company` e `undefined` (ID inexistent) sau `employees` gol, `company?.employees?.length === 0` e `true` (sau `undefined === 0` → `false`... de verificat exact) și se apelează `next()` **fără nicio verificare de rol**. Intenția pare „prima persoană care creează primul angajat", dar logica lasă o gaură.
2. **Crash / 500:** `providerIdentity` poate fi `undefined` → `providerIdentity.user_metadata` aruncă `TypeError` → 500 (info leak) în loc de 403.

**Risc:** un `customer` autentificat, membru al firmei A, ar putea manipula `/store/companies/:idB/employees` sau `/approval-settings` pentru firma B dacă nimereşte o firmă fără angajați listați, sau escaladează privilegii în propria firmă.

**Recomandare (P0):**
- Rescrie `fail closed`: dacă nu se poate stabili pozitiv că actorul are rolul cerut **pentru firma din `:id`** → 403.
- Verifică explicit că actorul e angajat al firmei `:id` (nu doar că are un rol undeva).
- Tratează `undefined` peste tot cu `403`, nu cu `next()` sau crash.
- Adaugă teste: membru firmă A încearcă operațiuni pe firmă B → 403.
- **Efort:** 1 zi (cu teste). Se documentează în `ROLLBACK`.

### 5.4 IDOR / autorizare la nivel de obiect
**Stare:** rute ca `/store/quotes/:id`, `/store/companies/:id`, `/store/orders/:id/shipping-info`
— unele verifică proprietarul (`shipping-info` „auth customer + verificare proprietar" conform
`ROLLBACK.md`; `quotes` GET listă filtrează pe `customer_id: req.auth_context.actor_id` ✅), dar
trebuie confirmat **rută cu rută** că fiecare `:id` e verificat contra actorului.

**Risc:** client A citește/modifică oferta, comanda, firma clientului B schimbând ID-ul din URL.

**Recomandare (P0):**
- Audit sistematic: pentru fiecare rută `/store/**/:id`, confirmă un check „resursa aparține `actor_id` / firmei actorului". Unde lipsește → adaugă.
- Preferă filtrarea în query (`filters: { id, customer_id: actor_id }`) în loc de fetch-apoi-compară.
- ID-uri: Medusa folosește ID-uri prefixate non-secvențiale (bine — greu de enumerat), dar autorizarea nu se bazează pe „ghicit greu".
- Teste IDOR pentru fiecare resursă.
- **Efort:** 1–2 zile audit + fix.

### 5.5 Autentificare Admin — hardening
**Stare:** `@medusajs/medusa/auth-emailpass` (scrypt-kdf, `logN:15` — bun). Fără MFA. Fără lockout.
Fără restricție IP pe `/app` și `/admin/*`. Verificare cod email există pentru `customer`
(`email-code-verification`, TTL 600s) dar **nu** pentru admini.

**Risc:** compromis cont admin = compromis total (produse, prețuri, comenzi, date clienți, export).
Login-ul admin e expus public pe `/app`.

**Recomandare:**
| Măsură | Detaliu | Efort | Prio |
|---|---|---|---|
| **MFA/2FA pentru admini** | TOTP. Medusa 2.x nu are built-in complet — opțiuni: (a) provider auth custom cu TOTP, (b) pune Admin-ul în spatele Cloudflare Access (email OTP / SSO) — **cel mai rapid și robust**, (c) VPN-only | (b) 0.5 zi | P0 |
| **Restricție acces `/app` + `/admin/*`** | Cloudflare Access policy (doar emailuri allowlist) SAU allowlist IP în reverse proxy SAU expune Admin doar pe LAN/VPN, nu pe internet | 0.5 zi | P0 |
| **Lockout login** | vezi §3 strat aplicație — și pentru `/auth/user/emailpass` | inclus în §3 | P1 |
| **Parole admin** | min 16 caractere, unice, în password manager; verificare HIBP | 0.1 zi | P0 |
| **Sesiuni** | TTL rezonabil (ex. 8h admin, 30 zile „remember" client); invalidare la schimbare parolă; `Secure`+`HttpOnly`+`SameSite=Lax/Strict` pe cookie | 0.5 zi | P1 |
| **Un singur super-admin** | Restul adminilor cu rol limitat (`ensure-role` pattern extins la Admin). Audit: cine are cont admin? | 0.5 zi | P1 |
| **Fără cont admin „de test"** | `admin@test.com / supersecret` din CLAUDE.md — **doar local**. Verifică că nu ajunge în prod | 0.1 zi | P0 |
| **Offboarding admin complet** | ⚠️ verificat 2026-09-10: în Medusa 2.19, ștergerea `user`-ului (`deleteUsers` / DELETE `/admin/users/:id`) **NU revocă autentificarea** — token-ul bearer al user-ului șters tot trece de `authenticate("user")` și accesează `/admin/*` (`/admin/users/me`→404, dar `/admin/customers`→200). Procedura de offboarding trebuie să șteargă și `provider_identity` + `auth_identity` (prin `Modules.AUTH`), sau să invalideze secretul JWT (revocă toate sesiunile). CLI-ul `medusa user` nu are `delete`. | 0.25 zi | P1 |

### 5.6 SSRF (Server-Side Request Forgery)
**Stare:** backendul face cereri ieșite către: SMTP, Colete Online API, S3/proxy, (viitor) PayU.
`key-exchange` și middleware storefront fac fetch la `NEXT_PUBLIC_MEDUSA_BACKEND_URL`.

**Risc:** dacă vreo rută acceptă un URL din input (webhook callback URL, „import din URL", avatar
prin URL) → atacatorul forțează serverul să lovească `169.254.169.254`, `localhost:9000/admin`,
Redis-ul, etc.

**Recomandare (P1):**
- Nu accepta URL-uri arbitrare din input. Dacă e necesar: allowlist de domenii, rezolvă DNS și respinge IP-uri private/loopback/link-local, blochează redirect-uri.
- Redis și Postgres ascultă doar pe `127.0.0.1` (vezi §8) → chiar și un SSRF nu ajunge ușor la ele din afară, dar din proces da.
- **Efort:** 0.5 zi (mai ales verificare că nu există astfel de input).

### 5.7 Rute custom — listă de auditat individual
Din `src/api/**/route.ts` (43 fișiere). Prioritate de audit:
- `admin/customers/[id]/{set-password,change-email,send-reset-password,set-password}` — operațiuni sensibile pe conturi, verifică că middleware-ul Medusa aplică `authenticate("user")` (implicit pe `/admin/*`) **și** un check de rol (altfel orice admin, chiar limitat, resetează parole).
- `admin/products/[id]/variants/inventory-items/batch` — operațiune batch.
- `store/carts/[id]/line-items/bulk` — operațiune bulk pe coș.
- `store/free-shipping/prices` — expune prețuri?
- `key-exchange` — vezi §6.7.
- `store/colete-online/{counties,cities}` — input → API extern.

**Efort:** 1–2 zile audit complet, tabel „rută · auth · rol · validare · autorizare obiect · rate-limit".

### 5.8 Business logic B2B — abuz
**Stare:** hooks pentru spending limits & approval (`src/workflows/hooks/`).

**Risc:** ocolirea limitei de cheltuială / a aprobării prin manipularea coșului direct pe API
(`/store/carts/*`), race condition (2 comenzi simultane sub limită care împreună o depășesc),
modificarea prețului liniei de comandă din client.

**Recomandare (P1):**
- Confirmă că limita de cheltuială și cerința de aprobare se re-verifică **la `complete cart`**, server-side, nu doar la „add to cart".
- Prețurile se calculează exclusiv server-side din catalog; ignoră orice preț din body.
- Lock/tranzacție pe verificarea limitei per firmă.
- **Efort:** 1 zi audit.

### 5.9 Login cu Google (OAuth) — `auth-google` *(adăugat: task 10)*
**Stare:** provider oficial `@medusajs/medusa/auth-google` în `Modules.AUTH`, activ doar când
`GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET` sunt setate. Provider separat `google` — nu atinge
identitățile `emailpass`. Callback-ul se face printr-o pagină storefront (`/[cc]/auth/google/callback`),
care apoi predă token-ul unui server action pentru cookie-ul `_medusa_jwt`.

**Risc & recomandare:**
| Punct | Notă | Prio |
|---|---|---|
| **Redirect URI** | `auth-google` folosește `GOOGLE_CALLBACK_URL` ca `redirect_uri`. Trebuie să fie **exact** una din „Authorized redirect URIs" din Google Cloud — allowlist strict, doar domeniul real în prod. | P0 |
| **`email_verified`** | `auth-google` respinge deja login-ul dacă Google raportează `email_verified: false` (anti account-takeover). Confirmat în sursă. | — |
| **Pre-account-linking** | Implementat: ruta custom `POST /store/customers/google-link` leagă identitatea Google de un client existent cu **același email verificat de Google** (`app_metadata.customer_id`). Login cu Google → același cont ca email/parolă. Match pe email e sigur fiindcă `auth-google` respinge `email_verified: false`. | — |
| **Rate-limit `/auth/*`** | Rutele `/auth/customer/google`, `/auth/customer/google/callback`, `/auth/token/refresh` — la reverse proxy (vezi §3). Fiecare callback = verificare `id_token` (RS256) + posibil `POST /store/customers`. | P0 |
| **`state` / CSRF OAuth** | Gestionat de `auth-google` (parametru `state` generat + stocat server-side, verificat la callback). | — |
| **Cookie sesiune** | Storefront + API same-site în prod (subdomenii ale aceluiași domeniu). `_medusa_jwt` rămâne `httpOnly`+`Secure`+`SameSite=strict` (deja setat în `cookies.ts`). | P0 |
| **`NEXT_PUBLIC_GOOGLE_LOGIN_ENABLED`** | Flag storefront explicit — butonul nu apare fără el. Ține-l sincron cu configul backend. | — |
| **Cont doar-Google fără parolă** | Rezolvat: `ensureEmailpassIdentity` (`src/lib/`) creează o identitate `emailpass` fără parolă la cerere, apelată de `google-link` + rutele admin `set-password` / `send-reset-password`. Adminul poate seta/reseta parola; apoi clientul poate loga și cu email/parolă în același cont. | — |
| **Scopuri minime** | Medusa cere `email profile openid` — suficient, nu extinde. | — |
| **`authMethodsPerActor`** | **REZOLVAT (task 16, 2026-09-07).** Înainte lipsea → `google` era disponibil și pentru actorul `user` (`GET /auth/user/google` → 200), deci login de admin prin Google, fără parolă. Acum `projectConfig.http.authMethodsPerActor = { user: ["emailpass"], customer: ["emailpass","google"] }`. Verificat: `/auth/user/google` → `400 not_allowed`. | — |

**Efort:** config P0 ~0.25 zi (peste integrarea făcută) + reverse proxy (§3).

---
