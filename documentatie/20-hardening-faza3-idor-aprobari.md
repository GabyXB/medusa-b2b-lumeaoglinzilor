Continuare din `19-hardening-securitate.md` (§31, Faza 3). Context/proces/rollback
generic: vezi capul acelui fișier.

---

## 31.3 — Faza 3.1: IDOR pe oferte + aprobări (2026-09-10)

Audit al celor 52 de rute custom (`middlewares.ts` + `route.ts` + workflow-uri).
`/admin/*` primesc `authenticate("user")` de la core Medusa (verificat: 401 fără
token). SQL brut: doar `invoice/service.ts`, parametrizat. Găsite și reparate:

- **`POST /store/quotes/:id/{accept,reject,messages,preview}`** — încărcau oferta
  doar după `id`. Doar `GET /store/quotes/:id` scopa inline pe `customer_id`.
  `customerAcceptQuoteWorkflow` confirmă order edit-ul + transformă draft order-ul
  în comandă reală → orice client autentificat accepta/respingea/comenta/previzualiza
  oferta oricui.
  Fix: **nou `backend/src/api/middlewares/ensure-quote-owner.ts`** — `ensureQuoteOwner()`
  (fail-closed, `quote.customer_id` == actor), pus explicit pe fiecare intrare `:id`
  din `store/quotes/middlewares.ts`. (Matcher-ul wildcard `:id/:action` nu prinde
  sub-rutele în Medusa.)
- **`POST /store/carts/:id/approvals`** — `createApprovalsWorkflow` crea approval pe
  orice `cart_id`. Fix în route: `cart.company.id` == firma actorului, altfel 403.
- **`POST /store/approvals/:id`** — `ensureCompanyAdmin` verifica doar „actorul e
  admin într-o firmă". Fix: **`ensureApprovalCompanyAccess()`** în `ensure-role.ts`
  (rezolvă `approval → cart → company`, cere `company_admin` al acelei firme).

Verificat live (backend repornit): A pe oferta proprie → 200; B pe oferta lui A
(GET/preview/reject/accept/messages) → **403**; B pe `carts/<A>/approvals` → 403;
`POST /store/approvals/<fake>` fără firmă → 403; listele + company IDOR fără regresie.

---

## 31.4 — Faza 3.5 + 3.6: bypass aprobare + escape email (2026-09-10)

**3.5 — bypass de aprobare (§5.8).** `validate-cart-completion.ts` (hook pe
`completeCartWorkflow`) verifica doar dacă există o aprobare **PENDING**. Cerința
„firma are `requires_admin_approval: true`" era impusă **doar de storefront**
(`payment-button/index.tsx` alege între „Plasează comanda" și „Cere aprobare").
Un `POST /store/carts/:id/complete` direct, fără să fi apelat
`POST /store/carts/:id/approvals`, trecea nestingherit.
Fix (`backend/src/workflows/hooks/validate-cart-completion.ts`): query-ul cartului
ia acum `company.approval_settings.*` + `approval_status.status`; dacă firma cere
aprobare și `approval_status.status !== APPROVED` → `throw`. (`approval_status` e
rollup-ul autoritar — devine `APPROVED` doar când nu mai sunt aprobări PENDING.)
**Verificat live 2026-09-10** (curl): firmă cu `requires_admin_approval=true`, coș cu
`metadata.company_id` + item + adrese + payment session → `POST /store/carts/:id/complete`
**direct** (fără nicio aprobare) → blocat, log `error: Cart requires approval before it
can be completed` (`validate-cart-completion.ts:50`), fără comandă. După crearea +
aprobarea aprobării (`status → approved`) → check-ul de aprobare nu se mai declanșează.
Nu s-a putut finaliza o comandă completă (toate shipping option-urile sunt `calculated`
prin Colete Online staging, care respinge adresele de test) — fără legătură cu 3.5.
Follow-up minor: eroarea iese ca **500 „An unknown error occurred"** (ca și check-ul
preexistent „Cart is pending approval" — ambele `throw new Error` într-un hook
`completeCartWorkflow.hooks.validate`); de tipat eventual `MedusaError` 400. Detalii: `testare.md` §2.0.

Nereparat (notat, rezolvat ulterior — vezi Bloc A A.4 în `22-hardening-legal-blocA.md`
§31.9): race condition la spending limit (2 `complete` simultane pot trece amândouă —
`checkSpendingLimit` = sumă comenzi + total, fără lock). `spending_limit = 0` =
„nelimitat" (design starter). Preț tampering — imposibil (`StoreAddLineItemsBulk` e
`.strict()`, doar `variant_id`+`quantity`).

**3.6 — HTML injection în email-uri (§6.5).**
`backend/src/modules/smtp-notifications/templates.ts` interpola `${...}` direct în
HTML fără escape — adresa de livrare a clientului, numele produsului, curier, AWB.
Fix: helper `esc()` (escape `& < > " '`) pe toate valorile interpolate + `safeUrl()`
(acceptă doar `http(s)://`, altfel string gol) pe href-urile `tracking_url` /
`reset_url`. Testat standalone: `<img onerror>` → escapat, `javascript:` → respins.
PDF factură (`invoice/pdf.ts`) = `pdfkit` `doc.text()` (fără HTML) → neatins.
Pagini legale = `react-markdown` fără `rehype-raw` → HTML brut nu se randează.

**Faza 3 = COMPLET + verificat.** (3.1 aici · 3.3 + 3.4 → `21-hardening-faza3-validare-audit.md`
· 3.5+3.6 aici, 3.5 verificat live 2026-09-10 — vezi `testare.md` §2.0 · 3.7+3.8 →
`21-hardening-faza3-validare-audit.md`.)
