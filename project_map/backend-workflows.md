# backend-workflows — `backend/src/workflows/**`

Logică de business ce traversează module. Pattern: `<domain>/steps/*` (pași atomici, cu compensare)
+ `<domain>/workflows/*` (compun pașii) + `index.ts` (re-export). `hooks/` = se leagă în workflow-urile
core Medusa (cart/order lifecycle) pentru a injecta reguli B2B.

## hooks/ — lifecycle core Medusa

| Fișier | Rol |
|---|---|
| `hooks/cart-created.ts` | La creare cart: leagă compania clientului de cart (`company-carts` link). |
| `hooks/order-created.ts` | La creare order: leagă compania de order (`order-company` link); folosit pentru raportare/aprobări. |
| `hooks/validate-add-to-cart.ts` | Blochează add-to-cart dacă depășește limita de cheltuieli a angajatului. |
| `hooks/validate-update-cart.ts` | Idem la update linie cart. |
| `hooks/validate-cart-completion.ts` | Blochează finalizarea cart-ului dacă e nevoie de aprobare și nu e obținută. |
| `hooks/product-variant-inventory-item-title.ts` | La creare variantă: setează titlul inventory item-ului (fix de UX în Admin stoc). |

## company/

| Fișier | Rol |
|---|---|
| `company/workflows/create-companies.ts` | Creează companie. |
| `company/workflows/update-companies.ts` | Actualizează companie. |
| `company/workflows/delete-companies.ts` | Șterge companie (+ cleanup). |
| `company/workflows/add-company-to-customer-group.ts` | Leagă compania de un customer group + mută toți angajații în grup. |
| `company/workflows/remove-company-from-customer-group.ts` | Invers. |
| `company/steps/create-companies.ts`, `update-companies.ts`, `delete-companies.ts` | Pași CRUD company module. |
| `company/steps/add-company-employees-to-customer-group.ts`, `remove-company-employees-from-customer-group.ts` | Sincronizează apartenența la customer group. |
| `company/{steps,workflows}/index.ts` | Re-export. |

## employee/

| Fișier | Rol |
|---|---|
| `employee/workflows/create-employees.ts`, `update-employees.ts`, `delete-employees.ts` | CRUD angajat + efecte laterale. |
| `employee/steps/create-employees.ts`, `update-employees.ts`, `delete-employees.ts` | Pași CRUD employee module. |
| `employee/steps/link-employee-to-customer.ts` | Creează link-ul `employee-customer`. |
| `employee/steps/add-employee-to-customer-group.ts` | Adaugă un angajat nou în grupul companiei. |
| `employee/steps/set-admin-role.ts`, `remove-admin-role.ts` | Acordă/revocă rol de admin în dashboard-ul Medusa pentru angajat. |
| `employee/{steps,workflows}/index.ts` | Re-export. |

## quote/

| Fișier | Rol |
|---|---|
| `quote/workflows/create-request-for-quote.ts` | Client: transformă cart-ul într-o cerere de ofertă (creează draft order + quote). |
| `quote/workflows/create-quote.ts`, `update-quote.ts` | Creare/actualizare ofertă. |
| `quote/workflows/merchant-send-quote.ts` | Merchant trimite oferta (status → trimisă, notificare client). |
| `quote/workflows/merchant-reject-quote.ts` | Merchant respinge cererea. |
| `quote/workflows/customer-accept-quote.ts` | Client acceptă → convertește draft order în order. |
| `quote/workflows/customer-reject-quote.ts` | Client respinge. |
| `quote/workflows/create-quote-message.ts` | Adaugă mesaj pe fir. |
| `quote/steps/create-quotes.ts`, `update-quotes.ts`, `create-quote-message.ts` | Pași pe quote module. |
| `quote/steps/validate-quote-acceptance.ts`, `validate-quote-rejection.ts` | Guard-uri de stare (nu poți accepta o ofertă deja acceptată etc.). |
| `quote/workflows/index.ts` | Re-export. |

## approval/

| Fișier | Rol |
|---|---|
| `approval/workflows/create-approvals.ts` | Creează cererile de aprobare pentru un cart în funcție de setările companiei. |
| `approval/workflows/update-approval.ts` | Approve/reject o aprobare + recalcul status agregat. |
| `approval/workflows/create-approval-settings.ts`, `update-approval-settings.ts` | CRUD setări de aprobare per companie. |
| `approval/steps/create-approvals.ts`, `update-approval.ts`, `delete-approvals.ts` | Pași pe approval module. |
| `approval/steps/create-approval-settings.ts`, `update-approval-settings.ts`, `delete-approval-settings.ts` | Pași setări. |
| `approval/steps/create-approval-status.ts`, `update-approval-statuses.ts` | Menține entitatea de status agregat per cart. |
| `approval/{steps,workflows}/index.ts` | Re-export. |

## order/

| Fișier | Rol |
|---|---|
| `order/workflows/update-order.ts` + `steps/update-order.ts` | Update generic de order folosit de fluxurile de ofertă/editare comandă. |

## invoice/ (custom)

| Fișier | Rol |
|---|---|
| `invoice/workflows/generate-invoice.ts` | Generează factura pentru o comandă: alocă număr, randează PDF, stochează fișierul, creează record `Invoice`. |
| `invoice/steps/generate-invoice.ts` | Pasul propriu-zis (idempotent — nu dublează factura). |
| `invoice/index.ts` | Export `generateInvoiceWorkflow`. |

Apelat din `src/subscribers/order-placed.ts`.

## contact-info/ & legal-page/ (custom)

| Fișier | Rol |
|---|---|
| `contact-info/workflows/upsert-contact-info.ts` + `steps/upsert-contact-info.ts` + `index.ts` | Upsert singleton date de contact. |
| `legal-page/workflows/upsert-legal-page.ts` + `steps/upsert-legal-page.ts` + `index.ts` | Upsert pagină legală după handle. |

## Alte

| Fișier | Rol |
|---|---|
| `workflows/README.md` | Notă din starter. |
