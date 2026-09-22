Continuare din `19-hardening-securitate.md` (§31, Faza 3). Context/proces/rollback
generic: vezi capul acelui fișier.

---

## 31.6 — Faza 3.3: validare rute admin „Cont client" (B4/B5) (2026-09-10)

Rutele `/admin/customers/:id/{set-password,change-email}` (widget „Cont client")
aveau validare slabă: `password.length < 8`; email doar `typeof === "string"`.

- **NOU `backend/src/api/admin/customers/validators.ts`** — `AdminSetCustomerPassword`
  (`.strict()`, `min(12)`, `max(200)`), `AdminChangeCustomerEmail` (`.strict()`,
  `z.string().email()` + `.transform` trim/lowercase).
- **NOU `backend/src/api/admin/customers/middlewares.ts`** (`adminCustomersMiddlewares`)
  — `authenticate("user", ["session","bearer"])` explicit pe cele 3 rute +
  `validateAndTransformBody` pe cele 2 POST-uri. Înregistrat în `admin/middlewares.ts`.
- **NOU `backend/src/lib/hibp.ts`** — `checkPwnedPassword()` prin Have I Been Pwned
  Pwned Passwords, API k-anonymity: trimite doar primele 5 caractere din SHA-1(parolă),
  compară sufixele local. Fără cheie. `AbortController` timeout 3s, header `Add-Padding`.
  **Fail-open**: la orice eroare (timeout/5xx/rețea) → `{ pwned: false }` + `logger.warn`,
  ca să nu blocheze o acțiune de suport din cauza unui terț căzut.
- `set-password/route.ts` — `req.validatedBody`; respinge parola == email; respinge
  parola confirmată în breșe HIBP („apare în breșe de securitate publice").
- `change-email/route.ts` — `req.validatedBody` (scoate verificările manuale +
  normalizarea, acum în validator).
- `backend/src/admin/widgets/customer-account-actions-widget.tsx` — validare client
  aliniată: `< 12` + parolă ≠ email.

**NEschimbat — gate de rol pe useri admin.** Medusa v2 core nu are RBAC pentru useri
admin; orice user admin poate opera pe orice client. Acceptabil cât timp există un
singur cont super-admin — de reevaluat înainte de al 2-lea (necesită un modul de roluri).
Rate-limiting pe `send-reset-password` = P1 (aplicație) / Cloudflare (edge, Faza 5).

Verificat: `tsc` curat; `pnpm medusa exec` bootează (middlewares se încarcă fără
eroare); `checkPwnedPassword("password123")` → `{pwned:true,count:2266543}`, parolă
aleatoare de 24 car → `{pwned:false}`.
**Verificat live 2026-09-10** (curl, admin QA nou): parolă 7 car → 400; `password12345`
(în breșe) → 400; parolă == email → 400 „Parola nu poate fi identică…"; câmp extra
(`.strict()`) → 400; parolă lungă aleatoare → `{success:true}`; fără token → **401**;
`change-email` invalid → 400; `Renamed_X@Exemplu.RO` → stocat normalizat. Detalii: `testare.md` §2.0.1.
Rollback: `rollback/sec-3.3-admin-customer-validation/`.

---

## 31.7 — Faza 3.4: info leak minor — free-shipping + approvals (2026-09-10)

**`store/free-shipping/prices` (nudge „transport gratuit de la X lei").**
`GET ?cart_id=<orice>` întorcea `item_total` al oricărui coș (ruta e publică — doar
`x-publishable-api-key`). ID-urile de coș nu sunt enumerabile, dar apar în URL-uri/loguri.
- `free-shipping/middlewares.ts` — `+authenticate("customer", ["session","bearer"],
  { allowUnauthenticated: true })` (nudge-ul trebuie să meargă și pentru vizitatori guest).
- `prices/route.ts` — citește `cart.customer_id`; dacă e setat (coș revendicat) și cererea
  NU vine de la acel client → **403 `{ prices: [] }`**. Coș de guest (fără `customer_id`)
  → neschimbat. *(înăsprit la verificarea live — inițial doar cererile autentificate erau
  verificate, ceea ce lăsa un guest cu un `cart_id` cunoscut să citească `item_total` al
  unui coș revendicat.)*
- **Verificat live 2026-09-10** (curl): A→coș B = 403; guest→coș revendicat = 403;
  guest→coș guest = 200. Detalii: `testare.md` §2.0.1.

**`store/approvals/route.ts` — `fields: ["*"]` (×2).** Ruta e deja scopată corect
(customer → company → propriile carts), deci nu era un leak cross-tenant, dar `["*"]`
riscă să trimită automat un câmp viitor sensibil. Enumerat:
- query `approval_status` → `["id", "cart_id", "status", "cart.approvals.id"]`
  (câmpurile din `ModuleApprovalStatus`).
- query `approval` → `["id", "cart_id", "type", "status", "created_by", "handled_by"]`
  (câmpurile din `ModuleApproval`).
Fără schimbare de comportament — doar trim al payload-ului (§18 „trim API responses").

Verificat: `tsc` curat; `pnpm medusa exec` bootează. Rollback: `rollback/sec-3.4-info-leak/`.

---

## 31.8 — Faza 3.7 (`pnpm audit`) + 3.8 (SSRF) (2026-09-10)

Raport complet + plan de remediere pentru rest: **`securitate/14-audit-dependinte.md`**.

**3.7 — dependințe.** `pnpm audit`: storefront **2 critical** (ambele `next@15.5.18`:
RCE neautentificat pe servere Windows, RCE Image Optimization AVIF, SSRF în Server
Actions/rewrites), backend 0 critical.
- `storefront/package.json` — `next` + `eslint-config-next` `15.5.18` → **`15.5.25`**
  (ultima linie 15.5.x; fără salt de major/minor). `pnpm install` → lockfile regenerat.
- `backend/package.json` — `nodemailer` `^9.0.5` → `^9.1.1` (`pnpm update nodemailer`;
  instalat 9.1.1, rezolvă DoS la parsing adrese). Bump tranzitiv `axios` 1.18.1 → 1.20.0.
- Restul (~100 high) = aproape integral tooling build/dev transitiv (eslint, jest,
  tailwind→sucrase, babel, webpack build-time, `@medusajs/cli`). Runtime transitive
  (`axios` via `medusajs-launch-utils`, `multer` via `@medusajs/medusa`, `sharp`) →
  recomandare `pnpm.overrides` + bump `sharp`, de aplicat de owner ca pas separat cu
  ciclul de testare din `securitate/14` §4.
- Verificat (ciclul §4): backend `tsc` + `pnpm build` + boot-check + `test:unit` 18/18 ✅;
  storefront `tsc` + `next lint` (doar 2 warning-uri preexistente) + `next build` ✅.
  Re-audit: storefront critical **2 → 0**, high 56 → 52; backend high 50 → 49.
  **Live 2026-09-10** (storefront repornit, `next@15.5.25` activ): `/ro` + rutele
  principale = 200; optimizarea de imagini `/_next/image` (sharp) = 200 PNG real;
  headere de securitate intacte. Detalii: `testare.md` §2.0.1.
- Rollback: `rollback/sec-3.7-deps/` (`package.json` + `pnpm-lock.yaml` × 2).

**3.8 — SSRF.** Niciun vector exploatabil. Toate cererile HTTP server-side merg spre
host-uri fixe (BNR / HIBP / Colete Online / Umami / MeiliSearch — base URL din
env sau constante). `hibp.ts` construiește doar `…/range/<5 hex din SHA-1>` — nu poate
schimba host-ul. `company.logo_url` (singura intrare „URL" de la user) e **stocat și
randat ca `<img src>`, niciodată fetch-uit server-side**. `invoice.pdf_url` re-fetch =
`file.url` setat de modulul File. Parametrii `fetchImpl` = puncte de injecție pt. teste.
Recomandare minoră (nu SSRF): `company.logo_url` → `z.string().url()` + gardă `^https?://`
— **aplicată ulterior**, vezi A.5 în `22-hardening-legal-blocA.md` §31.9.
