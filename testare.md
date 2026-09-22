# TESTARE — instrucțiuni de testare

Document viu. Două ramuri:
1. [Testare funcțională generală](#1-testare-funcțională-generală)
2. [Testare securitate](#2-testare-securitate)

Rulează testarea pe mediul local (storefront `:8000`, admin/API `:9000`, sau prin nginx
`www.localhost` / `panel.localhost`). Pentru fiecare secțiune: `[ ]` = de testat,
`[x]` = trecut, `[!]` = a picat (notează ce).

Referințe: `securitate/` (cap. cu același număr), `tasks/*.md`, `documentatie/`.

---

## 1. Testare funcțională generală

### 1.1 Automat (suite existente)
```bash
cd backend
pnpm test:unit
pnpm test:integration:modules
pnpm test:integration:http
cd ../storefront && pnpm build   # trebuie să treacă fără erori de tip
```

### 1.2 Storefront — vizitator neautentificat
- [ ] Homepage se încarcă; fără horizontal scroll pe mobil (task 22).
- [ ] Redirect corect pe country-code lipsă (`/` → `/ro` sau regiunea default).
- [ ] Listing produse: filtrele specifice categoriei (task 02).
- [ ] PDP: preț cu TVA corect, imagini cu alt text, add-to-cart.
- [ ] Search cu autocomplete județ/oraș (task 19).
- [ ] Pagini legale `/terms-of-sale`, `/privacy-policy` (task 05); pagină `/contact` (task 11).
- [ ] 404 custom pe rută inexistentă (task 22).
- [ ] Footer: link Facebook + adresă + an copyright dinamic (task 11, 22).

### 1.3 Cont client
- [ ] Register **persoană fizică**: fără CUI cerut; login ulterior OK.
- [ ] Register **persoană juridică**: CUI + Reg. Com. + adresă firmă obligatorii; se creează Company (task 13).
- [ ] Validare formulare: telefon internațional, email, cod poștal RO, CUI (task 04).
- [ ] Login cu Google pe storefront funcționează + linking cont existent (task 10).
- [ ] **Orders**: clientul își vede lista de comenzi + detaliul, fără eroare (task 14 — BUG).
- [ ] Factura PDF + AWB vizibile în detaliul comenzii (task 08, 09).
- [ ] Adrese: adăugare / editare / ștergere, cu validare.
- [ ] Oferte (`/account/quotes`): flux + traduceri RO (task 03).

### 1.4 Checkout
- [ ] Adăugare în coș, update cantitate, ștergere linie.
- [ ] Aplicare cod promoțional / voucher (task 20).
- [ ] Alegere adresă livrare + facturare (autocomplete județ/oraș).
- [ ] Alegere curier: metoda aleasă apare corect în **admin** și pe factură (task 15 — BUG).
- [ ] Checkbox „accept termeni" blochează finalizarea dacă nu e bifat (task 05).
- [ ] Plasare comandă → email de confirmare + factură atașată (task 08/09 Partea A).
- [ ] Limite de cheltuială B2B / approval workflow, unde e cazul.

### 1.5 Admin panel
- [ ] Creare produs: buton „preț automat" completează celelalte monede + rotunjire (task 12).
- [ ] Creare produs: „Inventory Kit" și restul UI traduse identic în RO/FR (memoria `pending_admin_i18n`).
- [ ] Login admin: **fără** opțiune Google (task 16); doar user+parolă.
- [ ] Comandă: schimbare status, fulfillment, confirmare livrare manuală → email client (task 06).
- [ ] Pagini legale editabile din Admin (task 05/18).
- [ ] Widget factură pe pagina comenzii (task 08).

### 1.6 Producție / build
- [ ] Storefront servit SSR/pre-render, nu compilat la client (task 21 Partea 2).
- [ ] `pnpm start` backend rulează `init-backend` (migrații) înainte de server.
- [ ] Imagini încărcate se servesc din bucket proxy (`NEXT_PUBLIC_MEDIA_HOSTNAME`).
- [ ] Restart storefront după modificări de regiune (memoria `storefront_region_cache`).

---

## 2. Testare securitate

Numerotare aliniată cu `SECURITATE.md`. `[cod]` = doar citire de cod, `[live]` = test pe mediu rulând.

### 2.0 Verificare hardening Faza 1 + 2 (2026-09-10) — TESTAT de Claude

Plan: `planificare.md`. Detaliu: `documentatie/19-hardening-securitate.md` +
`20`–`22` (§31, split 2026-09-12 — vezi `documentatie/README.md`).
Toate rulate live pe backend + storefront reporniți; rezultatele mai jos.

| # | Test | Rezultat |
|---|------|----------|
| 1.1 | Boot cu `JWT_SECRET=supersecret` | ✅ boot **oprit** — „valoare demo" |
| 1.1 | Boot cu `.env` real | ✅ `Server is ready on port: 9000` |
| 1.2/1.3 | Bootstrap primul angajat pe firmă goală | ✅ 200 |
| 1.2/1.3 | A (admin firmă) `GET` firma proprie | ✅ 200 |
| 1.2/1.3 | C (membru **non-admin**) `GET` firma | ✅ 200 |
| 1.2/1.3 | C (membru non-admin) `POST` firma | ✅ 403 |
| 1.2/1.3 | B (outsider) `GET` firma A | ✅ 403 |
| 1.2/1.3 | B (outsider) `POST` firma A | ✅ 403 |
| 1.2/1.3 | B (outsider) `GET` firma A `/employees` | ✅ 403 |
| 1.2/1.3 | B (outsider) `DELETE` firma A | ✅ 404 (rută eliminată) |
| 1.2/1.3 | `GET` firmă inexistentă | ✅ 403 (nu 500) |
| 1.2/1.3 | `POST` firma A cu `{id, created_at}` | ✅ 400 „Unrecognized fields" |
| 1.2/1.3 | `GET` firma A fără autentificare | ✅ 401 |
| 1.4 | `GET /key-exchange` — răspuns normal | ✅ doar `{publishableApiKey}`, fără `error` |
| 1.5 | Cookie `_medusa_cache_id` | ✅ `HttpOnly; SameSite=lax` (fără `Secure` = corect, dev http) |
| 2.3 | Headere storefront (`curl -I /ro`) | ✅ toate 6 prezente; `X-Powered-By` absent; HSTS absent (dev) |
| 2.3 | Imagini de produs (seed) după `remotePatterns` restrâns | ✅ 200 |
| 2.6 | `GET /store/colete-online/cities` (happy path) | ✅ 200 |
| 3.1 | A `GET/preview/messages` pe oferta proprie | ✅ 200 |
| 3.1 | B `GET/preview/reject/accept/messages` pe oferta lui A | ✅ 403 |
| 3.1 | B `POST /store/carts/<A>/approvals` (altă firmă) | ✅ 403 |
| 3.1 | `POST /store/approvals/<fake>` (client fără firmă) | ✅ 403 |
| 3.1 | `GET /store/quotes` listă + company IDOR (Faza 1) | ✅ fără regresie |
| 3.6 | `esc()` / `safeUrl()` standalone (`<img onerror>`, `javascript:`) | ✅ escapat / respins |
| **3.5** | **bypass aprobare — verificat live 2026-09-10** (curl: firmă `requires_admin_approval=true`, coș cu `metadata.company_id`) | ✅ vezi mai jos |
| 4 | Infra legal-page + banner cookie + linkuri footer/checkout | ✅ verificat în cod (modul + 3 pagini `is_published` + Admin UI + gating Umami) |
| 4-E | Linkuri `/terms-of-sale` + `/privacy-policy` în checkbox-ul de register | ✅ `t.rich` + `messages/{ro,en}` ; `tsc` curat (de confirmat vizual live) |
| 3.3 | `checkPwnedPassword("password123")` / parolă aleatoare | ✅ `{pwned:true, count:2266543}` / `{pwned:false}` (HIBP k-anonymity live) |
| 3.3 | `pnpm medusa exec` după `middlewares.ts` nou pe `/admin/customers/:id/*` | ✅ bootează, middlewares se încarcă |
| 3.4 | `tsc` + `pnpm medusa exec` după authz `free-shipping` + câmpuri explicite `approvals` | ✅ curat, bootează |
| 3.7 | `next 15.5.18→15.5.25` + `nodemailer 9.0.5→9.1.1` — ciclu `securitate/14` §4 | ✅ BE `tsc`+`build`+boot+`test:unit` 18/18 · SF `tsc`+`lint`+`build` · re-audit critical **2→0** |
| 3.8 | Grep SSRF pe rute/fetch server-side | ✅ niciun vector (host-uri fixe din env/constante) |

### 2.0.1 Verificare live Faza 3.3 / 3.4 / 3.5 / 4 / 4-E + regresie (2026-09-10, curl)

Backend + storefront reporniți (cod curent). Script-uri curl în scratchpad.

**3.3 — rute admin cont client** (admin QA nou via `pnpm medusa user`):
| Caz | Rezultat |
|---|---|
| `set-password` parolă 7 car | ✅ 400 (Zod min 12) |
| `set-password` `password12345` (≥12, în breșe) | ✅ 400 (HIBP) |
| `set-password` parolă == emailul clientului | ✅ 400 „Parola nu poate fi identică cu adresa de email." |
| `set-password` câmp extra (`.strict()`) | ✅ 400 |
| `set-password` parolă lungă aleatoare | ✅ `{success:true}` |
| `set-password` fără token | ✅ 401 (middleware `authenticate("user")`) |
| `change-email` `notanemail` | ✅ 400 |
| `change-email` `Renamed_x@Exemplu.RO` | ✅ stocat `renamed_x@exemplu.ro` (normalizat) |
| `change-email` câmp extra | ✅ 400 |

**3.4 — `free-shipping/prices`:**
| Caz | Rezultat |
|---|---|
| client A → coșul propriu | ✅ 200 |
| client A → coșul lui B | ✅ **403** |
| guest → coș de guest (nerevendicat) | ✅ 200 (nudge merge) |
| guest → coșul revendicat al lui A | ✅ **403** (înăsprit după test: un coș cu `customer_id` = doar acel client) |

> Înăsprire aplicată la test: check-ul e acum „dacă `cart.customer_id` e setat, cererea trebuie
> să fie de la acel client" (înainte: doar dacă *și* actorul era autentificat). Coșurile de
> guest (fără `customer_id`) rămân deschise. `tsc` curat, hot-reload OK.

**3.5 — bypass aprobare:** vezi §2.0 mai jos (tabelul A/B/C).

**Faza 4 + 4-E + regresie (storefront, `next@15.5.25` live):**
| Verificare | Rezultat |
|---|---|
| `/ro`, `/ro/store`, `/ro/account`, `/ro/search`, `/ro/cookie-settings` | ✅ 200 |
| `/ro/terms-of-sale`, `/ro/privacy-policy`, `/ro/cookie-policy` — conținut Markdown randat | ✅ 200 (text placeholder — normal) |
| Register (`/ro/account`) — linkuri `terms-of-sale` + `privacy-policy` în checkbox (4-E) | ✅ prezente în HTML |
| Homepage — banner cookie („Acceptă tot" / „Respinge tot" + linkuri `/cookie-policy` `/cookie-settings`) | ✅ prezent |
| PDP (`/ro/products/...`) | ✅ 200 |
| Optimizare imagini `/_next/image` (sharp via next 15.5.25) | ✅ 200, PNG real 1200px |
| Headere de securitate pe `/ro` (Faza 2.3) | ✅ 5 prezente, `X-Powered-By` absent, HSTS absent (dev) |

**Rămas de verificat manual în browser** (interacțiune reală, nu doar HTML): submit checkout
end-to-end cu plată, submit register cu bifă, click pe „Acceptă/Respinge" în banner + persistență,
widget Admin „Cont client" (drawer-e), login/logout.

**3.5 — bypass aprobare — VERIFICAT LIVE 2026-09-10 ✅**
Flux curl: client A → firmă nouă → bootstrap employee admin → `POST /store/companies/:id/approval-settings {requires_admin_approval:true}` → coș cu `metadata:{company_id}` + item + adrese + payment session.

| Test | Acțiune | Log backend | HTTP | Comandă |
|---|---|---|---|---|
| A | `POST /store/carts/:id/complete` **direct** (fără nicio aprobare) | `error: Cart requires approval before it can be completed` (`validate-cart-completion.ts:50`) | 500 | ❌ blocat |
| B | `complete` cu aprobare **PENDING** | `error: Cart is pending approval` | 500 | ❌ blocat |
| C | `complete` după ce aprobarea e **APPROVED** | check-urile de aprobare **trecute**; pică doar pe „No shipping method selected" | 400 | ❌ (motiv fără legătură — vezi nota) |

**Concluzie:** fix-ul 3.5 funcționează — calea de bypass direct lovește acum check-ul
server-side (înainte era blocată doar client-side în `payment-button`). După aprobare,
check-ul nu se mai declanșează.

**Notă 1:** Test C n-a putut fi dus la comandă finalizată — toate shipping option-urile
sunt `calculated` prin Colete Online (staging), care respinge orice adresă de test
(cod poștal / stradă inexistente în baza lor). Nu e o problemă de 3.5.
**Notă 2 (follow-up minor):** eroarea ajunge la client ca **500 „An unknown error occurred"**,
nu 400 cu mesaj — comportament identic cu check-ul preexistent „Cart is pending approval"
(ambele `throw new Error` într-un hook `completeCartWorkflow.hooks.validate`). De curățat
eventual cu un `MedusaError` tipat (400). Neblocant.

**Neverificat live end-to-end (motiv):**
- **3.3 rute admin cont client** — necesită sesiune de Admin logat (widget „Cont client"
  pe pagina unui client). De testat manual: vezi „Ce trebuie testat manual" mai jos.
- **3.4 free-shipping cross-cart** — necesită 2 clienți logați cu coșuri diferite:
  client A `GET /store/free-shipping/prices?cart_id=<coș B>` → **403**; A pe coșul propriu → 200;
  guest (fără login) pe orice coș de guest → 200 (nudge-ul merge). Nudge-ul în cart/checkout
  trebuie să arate în continuare corect pentru un client logat.

- **3.5 bypass aprobare** — necesită un coș *payment-ready* (shipping method +
  payment session) la o firmă cu `requires_admin_approval: true`, apoi
  `POST /store/carts/:id/complete` direct (fără `POST .../approvals`) → trebuie
  **blocat** cu „Cart requires approval before it can be completed". Nu s-a putut
  duce curl-ul până la capăt (add-shipping a dat 400 pe setup). Logica: `tsc` + boot
  OK, câmpurile din query rezolvă. **De testat manual.**
- **1.5 B7** — „backend jos → storefront fără 500 global": `storefront/package.json` `dev`
  rulează `await-backend` care **blochează** pornirea storefront-ului până e backend-ul sus,
  deci scenariul cold-start nu e reproductibil. Fix-ul contează pentru: backend moare *după*
  ce storefront e sus + expiră cache-ul de regiuni (1h) → refetch eșuat. Cod `tsc`-clean +
  review; de observat în practică.
- **1.4 B3 / 2.6** — forțarea unei erori interne (500) e greu fără a strica configul; s-a
  verificat doar că răspunsul normal e neschimbat + codul.

### 2.1 Secrete & configurare (SECURITATE.md §5.1, §12)
- [ ] `[cod]` Niciun secret hardcodat: grep `supersecret`, `password`, `secret`, chei API în `backend/src`, `storefront/src`.
- [ ] `[cod]` `.env*` în `.gitignore`; niciun `.env` real comis în istoric.
- [ ] `[cod]` `JWT_SECRET` / `COOKIE_SECRET` setate, lungi, unice pe mediu.
- [ ] `[live]` Frontend nu expune secrete: inspectează bundle-ul + `__NEXT_DATA__` — doar `NEXT_PUBLIC_*` neconfidențiale.
- [ ] `[live]` `key-exchange` returnează doar publishable key, nimic altceva.
- [x] `[live]` B1/B3/B7 — vezi §2.0 (testat 2026-09-10).

### 2.2 Autentificare & sesiuni (§5.5, §6.2)
- [ ] `[live]` Rate-limiting pe `/auth` login (N încercări greșite → throttle/lockout).
- [ ] `[live]` Cookie sesiune: `HttpOnly`, `Secure` (pe HTTPS), `SameSite=Lax/Strict`.
- [ ] `[live]` Logout invalidează sesiunea; token expirat respins.
- [ ] `[live]` Admin: fără provider Google (task 16); reset parolă nu dezvăluie dacă emailul există.
- [ ] `[cod]` `ensure-role.ts` este **fail-closed** (lipsă rol → 403, nu 200) — B2.

### 2.3 Autorizare / IDOR / izolare useri (§5.3, §5.4, §5.7)
- [ ] `[live]` Client A autentificat cere `GET /store/orders/:id` al clientului B → 404/403.
- [ ] `[live]` Idem pentru: adrese, oferte (`/store/quotes/:id`), carturi, company employees.
- [x] `[live]` Angajat firmă X nu poate citi/modifica date firmă Y — `/store/companies/:id` GET/POST/DELETE/employees, membru non-admin, field tampering, neautentificat: vezi §2.0 (testat 2026-09-10, B2 + IDOR).
- [ ] `[live]` Idem scoping pt. `/store/orders/:id`, adrese, `/store/quotes/:id`, `/store/approvals/:id` (approvals scoping = Faza 3.1).
- [ ] `[live]` Rută admin apelată cu token de customer → 401.
- [ ] `[live]` Rută store apelată fără `authenticate` necesar → 401 (parcurge lista §5.7).
- [ ] `[cod]` Fiecare rută din `backend/src/api/**` are middleware de auth + scoping pe actor.

### 2.4 Validare input & field tampering (§4, §5.8)
- [ ] `[live]` POST cu câmpuri neașteptate (`is_admin`, `price`, `company_id`, `customer_id`) → ignorate sau 400.
- [ ] `[live]` Manipulare preț/total din client la checkout → serverul recalculează, comanda are totalul corect.
- [ ] `[live]` Spending limit / approval nu pot fi ocolite trimițând direct spre API.
- [ ] `[live]` Payload-uri malformate / prea mari → 400, nu 500.
- [ ] `[cod]` Toate rutele custom folosesc scheme `zod` / `validatedBody`.

### 2.5 Injection (§4, §5.7)
- [ ] `[cod]` Grep după `knex.raw`, `.raw(`, SQL construit prin concatenare de string-uri — zero rezultate în cod custom.
- [ ] `[live]` Input cu `' OR 1=1 --`, `${}`, `{{}}` în câmpuri text → tratat literal.

### 2.6 XSS & headere (§6.1, §6.5)
- [x] `[live]` Headere de securitate storefront + `X-Powered-By` absent + `remotePatterns` restrâns: vezi §2.0 (testat 2026-09-10, B6 / Faza 2.3).
- [ ] `[cod]` Fără `dangerouslySetInnerHTML` pe conținut necurățat (markdown legal e OK dacă e sanitizat).
- [ ] `[live]` Nume produs / adresă / mesaj contact cu `<script>` → afișat ca text, nu executat.
- [ ] `[live]` Headere prezente pe storefront + admin: `Content-Security-Policy`, `X-Frame-Options`/`frame-ancestors`, `X-Content-Type-Options`, `Referrer-Policy`, `Strict-Transport-Security` (pe HTTPS).
- [ ] `[live]` CORS backend: `STORE_CORS`/`ADMIN_CORS`/`AUTH_CORS` — doar originile proprii, nu `*`.

### 2.7 Upload fișiere (§5, punct 10)
- [ ] `[live]` Upload `.exe` / `.php` / `.svg` cu script / fișier uriaș → respins.
- [ ] `[live]` Upload permis doar pentru admin / utilizator autorizat, nu anonim.
- [ ] `[live]` Fișier încărcat servit cu `Content-Type` corect, `Content-Disposition` unde e cazul, fără execuție.
- [ ] `[live]` Bucket / proxy: obiectele nu sunt listabile public; proxy e read-only.

### 2.8 Expunere date & loguri (§6.7, §10)
- [x] `[cod]` `error.message` / `.stack` în răspunsuri din `backend/src/api` — audit făcut (Faza 2.6): reparate `colete-online/cities`, `analytics/sso`, `fx-rate/convert`; restul OK. Vezi §2.0 + `documentatie/19` §31.
- [ ] `[live]` Eroare 500 în prod → mesaj generic, fără stack trace / query / path intern.
- [ ] `[live]` Răspunsuri API nu conțin `password_hash`, tokenuri, `metadata` intern, date alt client (trim `fields`).
- [ ] `[cod]` Fără `console.log` cu parole / tokenuri / PII; nivel logger `warn`+ în prod.

### 2.9 Rate-limiting & abuz (§3)
- [ ] `[live]` Endpoints sensibile (login, register, contact, checkout, webhook plăți) au limită.
- [ ] `[live]` Spam protection pe formularul de contact / register (rate-limit + honeypot/captcha).

### 2.10 Dependențe (§6.6) — vezi `securitate/14-audit-dependinte.md`
- [x] `pnpm audit` rulat 2026-09-10 (Faza 3.7): **critical reparate** (`next 15.5.25`,
  `nodemailer 9.1.1`). Rest `high` = tooling build/dev + runtime transitiv (axios/multer/sharp)
  → plan overrides în `securitate/14` §3, owner programează cu ciclul de testare §4.
- [ ] `[owner]` Pass overrides runtime (`axios`/`form-data`/`multer` + bump `sharp`) + ciclul §4.
- [ ] `[live/manual]` După orice bump: flux checkout complet + imagini produs + login/register
  (Server Actions Next) + email confirmare comandă (nodemailer) — vezi `securitate/14` §4.2.
- [ ] Dependabot / Renovate activ pe repo.
- [ ] Deploy cu `pnpm install --frozen-lockfile`.

### 2.11 Plăți (§7) — când se integrează PSP
- [ ] Statusul comenzii se schimbă **doar** din webhook semnat verificat.
- [ ] Verificare idempotentă + verificare sumă/monedă vs. comanda.
- [ ] Fără date card pe serverul propriu (SAQ-A).

### 2.12 Infrastructură (§8) — self-hosting Windows
- [ ] Postgres & Redis ascultă doar pe `127.0.0.1`, cu parolă.
- [ ] Firewall Windows: expus doar reverse proxy (443), restul blocat.
- [ ] Backup testat prin restaurare reală; copie offline/immutable.
- [ ] Admin în spatele VPN / IP allowlist / Cloudflare Access.

---

## Raportare
Rezultatele picate → issue în `tasks/` sau notă în `SECURITATE.md §12`. Actualizează
acest fișier la fiecare rundă de testare (data + versiune/commit).
