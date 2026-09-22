# 32 — IDOR: `GET`/`DELETE /store/companies/:id/employees/:employee_id` fără autorizare

Status: **DONE (2026-09-12)**, fix implementat și verificat live (2 firme separate,
4 variante de atac testate, toate blocate; operațiuni legitime confirmate
neafectate). Găsit + auditat în timpul unei discuții despre securitatea
`allowBootstrap` de la `ensureCompanyAccess` (task 26/27/29/30). Detalii complete ale
fix-ului + rezultate teste: `rollback/32-idor-employee-fix.md`.

**Punctul 3 (ultimul admin) — și el DONE (2026-09-12):** decizie owner — o firmă nu
poate ajunge la 0 admini prin ștergere sau retrogradare (`is_admin: false`).
Implementat la nivel de workflow (`ensureNotLastAdminStep`, acoperă și `admin/*` pe
lângă `store/*`), verificat live (blocare cu 1 admin, permis cu 2, protecție dinamică
după ce numărul de admini scade la loc la 1). Detalii: `rollback/32-idor-employee-fix.md`
§„Partea 2".

## Vulnerabilitate confirmată (P0, broken access control / IDOR)

`backend/src/api/store/companies/middlewares.ts` — pentru
`/store/companies/:id/employees/:employee_id` există intrări de middleware doar pentru
`GET` (linia ~98) și `POST` (linia ~108), **NU și pentru `DELETE`**. Singura gardă care se
aplică pe `DELETE` e regula globală de sus:
```
{ method: "ALL", matcher: "/store/companies*", middlewares: [authenticate("customer", [...])] }
```
adică **doar autentificare, fără verificare că angajatul `:employee_id` aparține firmei
`:id` sau că actorul e admin al acelei firme**.

Confirmat direct în cod — handler-ul (`.../[employeeId]/route.ts`) nu face nicio verificare
suplimentară:
```ts
export const DELETE = async (req: MedusaRequest, res: MedusaResponse) => {
  const { employeeId } = req.params;
  await deleteEmployeesWorkflow.run({ input: [employeeId], container: req.scope });
  res.json({ id: employeeId, object: "employee", deleted: true });
};
```

**`GET` are aceeași lipsă** (doar `validateAndTransformQuery`, fără `ensureCompanyAccess`)
— scurgere de date: orice client autentificat poate citi orice angajat din orice firmă
(`spending_limit`, `is_admin`, `customer.id` — deci și ce alt client aparține cărei firme).

### Lanț de exploatare (company takeover)

Combinat cu `ensureCompanyAccess({ allowBootstrap: true })` de pe
`POST /store/companies/:id/employees` (care permite oricui autentificat să devină admin
al unei firme **dacă firma are 0 angajați** — corect pentru bootstrap-ul propriei firme
noi, dar periculos combinat cu bug-ul de mai sus):

1. Atacatorul (orice cont autentificat, chiar fără email verificat — vezi mai jos) află/
   ghicește `employee_id`-uri ale firmei-țintă (apar necriptat în răspunsuri API, ex.
   `emp_01M2...`, sau via `GET` neprotejat de mai sus).
2. `DELETE /store/companies/:companyId/employees/:employeeId` repetat → șterge toți
   angajații firmei-țintă (inclusiv adminul).
3. Firma ajunge la 0 angajați → `POST /store/companies/:companyId/employees` cu
   `allowBootstrap` → atacatorul se adaugă pe sine ca `is_admin: true`.
4. Atacatorul controlează acum firma (date companie, limite de cheltuieli, aprobări,
   posibil istoricul de comenzi legat de acea firmă).

**Verificat live 2026-09-12** (cont de test creat + șters prin API, vezi jurnal sesiune):
am confirmat că `POST /store/companies` + `POST .../employees` (bootstrap) funcționează
fără nicio verificare de proprietate, exact cum descrie codul — nu doar teoretic din citit
codul.

## Constatare conexă (nu blochează, dar amplifică riscul): verificarea de email nu e
impusă de backend

`GET /store/customers/me/verification-status` întoarce `verified: true` dacă nu s-a
cerut niciodată un cod pentru acel cont (`verifications.length === 0`). Gate-ul de
verificare există **doar în storefront** (`AccountPageLayout`), nu ca middleware pe
niciun `/store/*`. Deci un atacator poate crea conturi + exploata bug-ul de mai sus
100% scriptat, fără emailuri reale. Nu e musai de reparat acum (comportament comun la
multe platforme), dar merită o decizie explicită a owner-ului: se acceptă acces
pre-verificare la acțiuni sensibile (creare firmă, angajați) sau se impune verificare
server-side pentru anumite rute?

## Fix propus (de implementat)

1. **`backend/src/api/store/companies/middlewares.ts`** — adaugă intrare de middleware
   pentru `DELETE /store/companies/:id/employees/:employee_id`:
   `ensureCompanyAccess({ requireAdmin: true })` (același pattern ca `POST` pe aceeași
   rută, linia 108-119).
2. Aceeași firmă — adaugă `ensureCompanyAccess()` (fără `requireAdmin`, ca la
   `GET .../employees` list) pe `GET .../employees/:employee_id`, ca să nu mai poată
   citi oricine angajați din firme străine.
3. **De decis cu owner**: blocare ștergere ultimul admin/ultimul angajat al unei firme
   (integritate date, nu doar autorizare) — ex. `deleteEmployeesWorkflow`/step-ul
   asociat verifică `company.employees.length > 1` sau că mai rămâne cel puțin un
   `is_admin` înainte de a permite ștergerea, altfel 409/400. Alternativ: dacă se
   dorește păstrarea posibilității de a goli complet o firmă, atunci `allowBootstrap`
   ar trebui restricționat suplimentar (ex. doar dacă firma a fost creată de acel
   customer sau într-o fereastră scurtă după creare) — de discutat, are trade-off-uri.
4. Test regresie (după fix): cont B (neangajat al firmei A) → `DELETE` pe un angajat
   al firmei A → așteptat 403 (era 200 înainte de fix); `GET` pe angajat al firmei A →
   403/404 (era 200 cu date complete înainte).

## Audit sistematic efectuat (2026-09-12) — restul rutelor `store`

Verificate TOATE fișierele `middlewares.ts` din `backend/src/api/store/` + fiecare
`route.ts` cu parametru dinamic (`:id`), metodă cu metodă (`GET`/`POST`/`PUT`/`DELETE`),
comparând middleware-urile înregistrate cu ce verifică efectiv handler-ul:

- **`quotes/*`** — corect, toate rutele cu `:id` au `ensureQuoteOwner()` (comentariu în
  cod: „Faza 3.1" hardening anterior).
- **`approvals/*`** — corect, `ensureCompanyAdmin()` global + `ensureApprovalCompanyAccess()`
  + `ensureApprovalType` pe `POST /:id`.
- **`carts/:id/approvals`** — corect, verificare inline `cart.company.id === actor.company.id`
  (comentariu „Faza 3.1").
- **`orders/:id/shipping-info`** — corect, verificare inline `order.customer_id === customer_id`.
- **`companies/:id`** (fără employees) — corect, `ensureCompanyAccess()` / `{requireAdmin:true}`.
- **`companies/:id/employees`** (listă + creare) — corect (`GET` cu `ensureCompanyAccess()`,
  `POST` cu `requireAdmin + allowBootstrap`, discutat mai sus).
- **`companies/:id/employees/:employee_id`** — **VULNERABIL** (acest task).
- **`customers/me/*`**, **`customers/google-link`** — corect (scop pe `me`/token propriu,
  nu pe parametru extern).
- **`free-shipping/prices`** — corect, `allowUnauthenticated` + verificare inline
  `cart_id` (comentariu „Faza 3.4").
- **`carts/:id/line-items/bulk`** — fără autentificare, dar operează pe `cart_id`
  generic (pattern standard Medusa — coșurile de guest sunt accesibile prin id, nu
  printr-un cont; nu e o gaură introdusă de acest cod, e comportamentul de bază al
  cart-urilor Medusa). Nu recomand schimbare aici.
- **`colete-online/*`**, **`campaigns/active`**, **`search`**, **`legal-pages/:handle`**,
  **`contact-info`** — date publice de referință, fără date sensibile, autorizare
  irelevantă.

Rutele `admin/*` **nu au fost auditate în profunzime** — Medusa impune autentificare
admin global pe tot `/admin/*` prin framework (nu per-rută ca la `store`), iar
utilizatorii admin sunt personal de încredere (owner/staff), deci scoping per-firmă nu
se aplică la fel de strict acolo. Dacă se dorește, se poate face un audit separat.

## Legătură
Descoperit în contextul task 26/27/29/30 (register + ștergere cont). `securitate/`
(planul de securitate, task 07) — de adăugat ca bug nou dacă owner-ul ține evidența
acolo.
