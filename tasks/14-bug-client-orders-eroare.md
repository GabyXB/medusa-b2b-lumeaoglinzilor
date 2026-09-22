# 14 — BUG: clientul nu-și vede comenzile (eroare pe Orders)

Status: **FIXAT ȘI VERIFICAT** (2026-09-07 — user a confirmat live). Vezi `ROLLBACK.md` „Bug 14".

## Cauză (confirmată)
`orders/page.tsx` apela necondiționat `retrieveCompany(customer?.employee?.company_id!)`.
După introducerea alegerii persoană fizică / juridică la register, clientul persoană
fizică nu are `employee` → `company_id` e `undefined` → `GET /store/companies/undefined`
→ ruta backend rulează `query.graph(..., { throwIfKeyNotFound: true })` → aruncă →
`retrieveCompany` nu prinde eroarea → toată pagina Orders crapă.

## Fix aplicat (1 fișier, doar storefront)
`storefront/src/app/[countryCode]/(main)/account/@dashboard/orders/page.tsx`:
- `retrieveCompany` se apelează doar dacă există `company_id`.
- `listOrders()` + `listApprovals()` au `.catch()` cu fallback (ca pe dashboard).

## De verificat live
- [ ] Client persoană fizică → `/account/orders` se încarcă (comenzi sau „no orders").
- [ ] Client angajat companie → apare secțiunea „Pending Approvals" dacă firma are aprobări.
- [ ] `cd storefront && npx tsc --noEmit` fără erori.

---
## (istoric) De aflat în investigație

## Simptom
Pe partea de client, la secțiunea Orders (`/account` → comenzi), clientul nu poate
vedea comenzile făcute — pagina dă eroare.

## De aflat în investigație
- Eroare pe ce ecran exact: lista comenzi (`/account/orders`) sau detaliu comandă
  (`/account/orders/details/:id`)?
- Mesajul/stack-ul erorii: din consola browser, din Network (răspuns 4xx/5xx de la backend),
  sau din logurile backend.
- Se întâmplă pentru toți clienții sau doar cei cu company link / anumite comenzi?
- Regresie recentă? (task 08/09 au adăugat factură + AWB pe comandă — posibil câmp lipsă
  în răspuns sau `fields`/relație invalidă în query.)

## Zone probabile
- Storefront: `src/lib/data/orders.ts`, `src/modules/account/components/order-*`,
  `src/app/[countryCode]/(main)/account/@dashboard/orders/*`
- Backend: rute `store/orders`, eventual middleware de scoping customer/company,
  link `order-company.ts`
- Subscriberii/relațiile adăugate de task 08 (invoice) și 09 (AWB) pe order

## Livrabil pas 1
Raport: ecran, eroare exactă, cauză identificată, fix propus (1 fișier) — apoi aștept confirmare.
