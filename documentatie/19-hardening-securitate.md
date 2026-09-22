# §31 — Hardening de securitate înainte de migrarea pe domeniu

Context: owner-ul a cumpărat domeniul și vrea o trecere de securitate **înainte** de
a-l conecta (momentul conectării = momentul în care site-ul devine atacabil).
Plan de execuție: **`planificare.md`** la rădăcină (6 faze, tracker de status).
Ce are owner-ul de făcut (Windows / Cloudflare / DNS): **`securitate/10-owner-ops-checklist.md`**.
Sursă: folderul `securitate/` (plan task 07) + un audit de cod nou (2026-09-10).

**Acest fișier acoperă doar Faza 1 + Faza 2.** Faza 3 (IDOR + validare + audit
dependințe), Faza 4 (Legal/GDPR) și Bloc A (`planificare_2.md`) sunt în fișierele
următoare — vezi `documentatie/README.md` maparea § → fișier.

Rollback: `ROLLBACK.md`, secțiunile „Securitate Faza 1.*" / „Securitate Faza 2.*"
+ `rollback/sec-*/`. Repo fără git → backup manual = singurul undo.

---

## 31.1 — Faza 1: bug-uri critice de cod (2026-09-10)

### B1 — secrete cu fallback `"supersecret"`
`medusa-config.ts` avea `jwtSecret: process.env.JWT_SECRET || "supersecret"` (+ cookie).
Cine cunoștea valoarea publică putea forja JWT-uri de admin.

- **Nou:** `backend/src/lib/assert-env.ts` — `assertEnv()`, apelat în `medusa-config.ts`
  imediat după `loadEnv`. Oprește boot-ul dacă:
  - lipsește `DATABASE_URL` / `JWT_SECRET` / `COOKIE_SECRET` / `STORE_CORS` / `ADMIN_CORS` / `AUTH_CORS`;
  - `JWT_SECRET` / `COOKIE_SECRET` sunt valori demo (`supersecret`, `secret`, `changeme`, …),
    au sub 32 de caractere, sau sunt identice între ele.
  - warning (nu throw) dacă în `NODE_ENV=production` CORS conține `localhost` / `docs.medusajs.com`.
- `medusa-config.ts`: `jwtSecret: process.env.JWT_SECRET!` (fără fallback).
- `backend/.env` local: secrete dev noi de 64 de caractere. **Prod: se generează altele.**

### B2 + IDOR pe `/store/companies/:id` — bypass de autorizare
`ensure-role.ts` (vechi): `if (company?.employees?.length === 0) return next()` →
bypass complet pe firmă goală/inexistentă; în plus verifica doar că actorul e
`company_admin` *undeva*, nu că aparține firmei din `:id` (un admin al firmei A putea
opera pe firma B); `providerIdentity` undefined → crash 500.
`GET/POST/DELETE /store/companies/:id` nu aveau **niciun** guard → orice client logat
citea / modifica / **ștergea** orice firmă; `GET /:id/employees` la fel.

- **`ensure-role.ts` rescris fail-closed:**
  - `ensureCompanyAccess({ requireAdmin?, allowBootstrap? })` — verifică prin link-ul
    `employee ↔ customer` că actorul e angajat (opțional admin) al firmei din `:id`.
    Sursa de adevăr = `employee.is_admin` (câmp de model, corect și pentru conturi Google;
    vechiul `provider_identity.user_metadata.role` se seta doar pe identitatea `emailpass`).
  - `allowBootstrap: true` — permite acțiunea dacă firma nu are încă niciun angajat.
    Necesar pentru înregistrarea unei firme noi (fluxul creează firma, apoi clientul se
    adaugă pe sine ca prim angajat admin). Se aplică **doar** pe
    `POST /store/companies/:id/employees`.
  - `ensureCompanyAdmin()` — guard tranzitoriu pentru `/store/approvals*` (unde `:id` e
    id de aprobare, nu de firmă): doar „actorul e admin într-o firmă". Scoping per-aprobare
    → `planificare.md` Faza 3.1.
  - `ensureRole()` păstrat ca alias deprecated → `ensureCompanyAccess({ requireAdmin: true })`.
- `store/companies/middlewares.ts`: guard pe `GET/POST /:id` + `GET /:id/employees`;
  `POST /:id` primește acum `validateAndTransformBody(StoreUpdateCompany)` (`.strict()`).
- `store/companies/[id]/route.ts`: **eliminat `export const DELETE`** (ștergerea unei
  firme = doar din Admin; storefront-ul nu apela ruta); `...req.body` → `...req.validatedBody`.
- `store/approvals/middlewares.ts`: `ensureRole` → `ensureCompanyAdmin`.
- `integration-tests/http/companies/companies.spec.ts` rescris cu cazuri IDOR (client B → 403).

**Verificat live** (curl, backend repornit): membru → 200; outsider `GET/POST` firmă →
403; `GET /:id/employees` → 403; `DELETE` → 404; firmă inexistentă → 403; body cu
`{id, created_at}` → 400 „Unrecognized fields"; înregistrare firmă nouă → OK.

### B3 — leak `error.message` în `key-exchange`
`key-exchange/route.ts` (rută publică neautentificată) întorcea
`res.status(500).json({ error: error.message })`. Acum: `logger.error` intern +
`{ message: "Internal server error" }`.

### B7 — cookie `_medusa_cache_id` + reziliență middleware storefront
`storefront/src/middleware.ts`:
- cookie `_medusa_cache_id` primește `httpOnly` + `sameSite: "lax"` + `secure` (prod);
- `getRegionMap` prinde erorile de `fetch` (backend jos) → servește harta cache-uită în
  loc să arunce (înainte: 500 pe tot site-ul);
- `middleware()` prinde orice excepție rămasă din `getRegionMap` → `NextResponse.next()`.
- `_medusa_cart_id` (linia ~158) neatins — poate fi citit client-side; audit separat (Faza 3).

---

## 31.2 — Faza 2: headers, config, erori (2026-09-10)

### 2.1 + 2.2 — `backend/.env.template` (B8 + CORS prod)
Antetul rescris: `JWT_SECRET` / `COOKIE_SECRET` = `__GENEREAZA_MA__` (nu `supersecret`);
scos `https://docs.medusajs.com` din cele 3 variabile CORS; blocuri de comentarii
(variabile obligatorii la boot, forma CORS de prod = doar domeniile reale, parolă
Redis/DB în prod). Fără efect runtime — un `.env` copiat din noul template nu pornește
până nu se generează secrete reale (comportament dorit, `assertEnv`).

### 2.3 — security headers storefront (B6)
`storefront/next.config.js` nu avea **nicio** funcție `headers()`.
- `poweredByHeader: false` (scoate `X-Powered-By`).
- `async headers()` pe toate rutele: `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy: camera=(), microphone=(), geolocation=(), browsing-topics=()`,
  `Cross-Origin-Opener-Policy: same-origin`, `X-DNS-Prefetch-Control: off`.
  `Strict-Transport-Security` — **doar** când `NODE_ENV=production` (în dev e http://localhost).
- `images.remotePatterns` restrâns: păstrat `localhost` (dev) +
  `medusa-public-images.s3.eu-west-1.amazonaws.com` (imaginile din seed, verificat în DB) +
  host-ul din `NEXT_PUBLIC_MEDIA_HOSTNAME`; scos `*.s3.*.amazonaws.com`,
  `*.s3.amazonaws.com`, `github.com`, `medusa-server-testing.*` (suprafață de open-proxy pe Next Image).

**Verificat live** (`curl -I`): toate cele 6 headere prezente, `X-Powered-By` absent,
imaginile de produs se încarcă (200). `pnpm build` OK.

### 2.6 — error handling generic pe rutele custom (§6.7)
Audit al celor 52 de `route.ts` din `backend/src/api`. Reparate 3 (restul: log intern /
mesaje de workflow pe 400 / `throw` prin handler-ul Medusa care ascunde stack-ul în prod):
- `store/colete-online/cities/route.ts` (**public**): `MedusaError` cu
  `Colete Online lookup failed: ${error.message}` → mesaj generic „Serviciul de
  localități este temporar indisponibil" + `logger.error` cu detaliul.
- `admin/analytics/sso/route.ts`: `message: e.message` → `"Autentificare Umami eșuată."` + log.
- `admin/fx-rate/convert/route.ts`: `message: \`Curs BNR indisponibil: ${detail}\`` →
  mesaj generic (detaliul rămâne doar în log, unde era deja).

### Rămân în Faza 2 (după, cu domeniul real)
- **2.4** CSP `Report-Only` în `next.config.js` + nginx — **DONE**, vezi `22-hardening-legal-blocA.md` §31.9.
- **2.5** nginx: blocuri `server` de domeniu real + HSTS/CSP active + `server_tokens off` — **DONE** (A.2), vezi `22-hardening-legal-blocA.md` §31.9.

**Faza 1 + Faza 2 = COMPLET.** Continuarea: Faza 3 → `20-hardening-faza3-idor-aprobari.md`
(§31.3, §31.4) + `21-hardening-faza3-validare-audit.md` (§31.6, §31.7, §31.8). Faza 4
(Legal/GDPR) + Bloc A (`planificare_2.md`) → `22-hardening-legal-blocA.md` (§31.5, §31.9).
