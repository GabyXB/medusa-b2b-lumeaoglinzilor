# backend-admin-ui — `backend/src/admin/**`

Extensii ale dashboard-ului Admin Medusa (Vite + React + `@medusajs/ui`). `routes/` = pagini noi
(`defineRouteConfig`), `widgets/` = injectate în zone existente (`defineWidgetConfig`), `components/` =
UI reutilizabil (mare parte portat din admin-ul core Medusa), `hooks/` = React Query wrappers peste API.

> Grupurile mari și repetitive (`components/common/**`) sunt descrise la nivel de pattern.

## routes/ — pagini custom

| Fișier | Rol |
|---|---|
| `routes/companies/page.tsx`, `[companyId]/page.tsx` | Listă companii + pagină de detaliu (angajați, setări aprobare, customer group). |
| `routes/companies/components/*` | Drawer-e/formulare: create/update companie, approval-settings, customer-group, + sub-folder `employees/` (create/update angajat). |
| `routes/quotes/page.tsx`, `[quoteId]/page.tsx`, `[quoteId]/manage/page.tsx` | Listă oferte, detaliu ofertă, ecran de gestiune (editare linii/prețuri ofertă). |
| `routes/quotes/components/quote-details/*` | Header, items, cost breakdown, total pentru detaliul ofertei. |
| `routes/quotes/components/quote-manage/*` | Formular + tabel editabil de linii pentru gestiunea ofertei. |
| `routes/quotes/components/quote-messages.tsx`, `quote-status-badge.tsx`, `quotes-table.tsx`, `table/*` | Fir mesaje, badge status, tabel + coloane/filtre/query. |
| `routes/approvals/page.tsx` | Listă aprobări la nivel de admin + acțiuni approve/reject. |
| `routes/approvals/components/*` | `approval-actions`, `approvals-items-popover`, `approvals-table`, `table/{columns,filters,query}`. |
| `routes/contact-info/page.tsx` | Editor date de contact magazin. |
| `routes/legal-pages/page.tsx` | Editor pagini legale (Termeni / Confidențialitate). |
| `routes/orders/create/page.tsx`, `create/order-create-form.tsx` | Flux custom de creare comandă manuală din Admin. |

## widgets/ — injectate în zone existente

| Fișier | Rol |
|---|---|
| `widgets/auto-price-injector-widget.tsx` | Widget global (`topbar`) care montează `auto-price-injector` (butonul „⇄ Preț automat" în grila de prețuri variante). |
| `widgets/customer-company-widget.tsx` | Pe pagina customer: arată/leagă compania și rolul angajatului. |
| `widgets/customer-account-actions-widget.tsx` | Pe pagina customer: acțiuni (set/reset parolă, schimbă email). |
| `widgets/order-invoice-widget.tsx` | Pe pagina order: status factură + buton generează/descarcă PDF. |
| `widgets/order-courier-widget.tsx` | Pe pagina order: AWB Colete Online, tracking, generare AWB. |
| `widgets/order-create-button-widget.tsx` | Buton „Creează comandă" către ruta custom de order create. |
| `widgets/product-stock-widget.tsx` | Pe pagina produs: ajustare rapidă stoc per variantă. |
| `widgets/inventory-quick-adjust-widget.tsx` | Pe pagina inventory item: ajustare rapidă nivel stoc. |
| `widgets/sync-native-inventory-widget.tsx` | Widget global (`topbar`): invalidează cache-ul React Query când se editează stoc pe ecranele native. |
| `widgets/hide-inventory-kit-column-widget.tsx` | Ascunde coloana „Has inventory kit" din grila de variante (curățare UX). |
| `widgets/inventory-item-hide-empty-toolbar-widget.tsx` | Ascunde toolbar-ul gol de pe tabelul Locations al inventory item-ului. |

## components/

| Fișier / grup | Rol |
|---|---|
| `components/common/**` | Primitive portate din admin-ul core Medusa: `form/`, `table/data-table/**` (+ filtre, celule), `modals/route-focus-modal/**`, `skeleton/`, `filtering/`, `action-menu`, `delete-prompt`, `json-view-section`, `thumbnail`, `cool-switch`. Stilizare + comportament, fără logică de business proprie. |
| `components/stock-adjust-drawer.tsx` | Drawer partajat de ajustare stoc (folosit de widget-urile de inventar). |
| `components/index.ts` | Re-export. |

## hooks/, lib/, utils/, i18n/

| Fișier | Rol |
|---|---|
| `hooks/api/*.tsx` | React Query hooks per domeniu: `approvals`, `companies`, `customers`, `employees`, `quotes`, `regions`, `sales-channels`, `variants`, `order-preview`. |
| `hooks/use-data-table.tsx`, `use-query-params.tsx`, `regions.tsx` | Helper-e tabel + query params + regiuni. |
| `lib/client.ts` | Instanță `sdk` (Medusa JS SDK) pentru extensiile Admin. |
| `lib/auto-price-injector.ts` | Logica DOM: injectează butonul „preț automat" în grila de prețuri, cheamă `admin/fx-rate/convert`, scrie în input-uri (task 12). |
| `lib/sync-with-native-inventory.ts` | Hook care ascultă mutațiile React Query native de stoc și resincronizează widget-urile proprii. |
| `lib/query-key-factory.ts` | Chei React Query centralizate. |
| `utils/format-amount.ts`, `currency-symbol-map.ts`, `index.ts` | Formatare sume/valute în Admin. |
| `i18n/index.ts` | Traduceri B2B pentru Admin (RO hardcodat — de făcut toggleable EN/RO, vezi memoria „pending admin i18n"). |
| `tsconfig.json`, `README.md` | Config + notă starter. |
