# §63 — Eliminare export SAGA (task 08 Faza 2+4 reversate)

Lotul 2/3 din curățarea payment/accounting/analytics cerută de owner (vezi
`documentatie/36-eliminare-payu.md` pt. lotul 1 și context). Factura PDF
(task 08 Faza 1) **rămâne neatinsă** — s-a șters doar partea de export către
softul de contabilitate SAGA.

## Ce s-a șters

- `backend/src/modules/invoice/saga-export.ts` — generare XML factură
  format SAGA C (`renderSagaXml`, `stripDiacritics`).
- `backend/src/modules/invoice/saga-articole-export.ts` — generare XML
  catalog produse SAGA (`renderSagaArticoleXml`, tipul `SagaArticol`).
- `backend/src/modules/invoice/saga-articole-csv.ts` — generare CSV catalog
  produse SAGA (calea confirmată prin import real, task 08 Faza 4).
- `backend/src/modules/invoice/judet-codes.ts` — tabelă coduri județ,
  folosită doar de `saga-export.ts`.
- `backend/src/api/admin/orders/[id]/invoice/saga-xml/route.ts` — ruta ce
  servea XML-ul facturii.
- `backend/src/api/admin/products/export/saga-articole/route.ts` — ruta
  `GET .../saga-articole?format=xml|csv`.
- `backend/src/admin/widgets/product-saga-export-widget.tsx` — widget-ul cu
  butoanele „Descarcă catalog SAGA" din lista de produse admin.
- Butonul „Descarcă XML SAGA" din `order-invoice-widget.tsx` (restul
  widget-ului — serie/număr, emisă, email trimis, „Descarcă PDF", „Generează
  factură" — rămâne neschimbat).

## Ce a rămas neatins

- Tot restul modulului `invoice` (model, migrație, `pdf.ts`, `service.ts`,
  `allocateNumber`, subscriber `order.placed`, ruta
  `admin/orders/[id]/invoice`) — generarea facturii PDF funcționează exact
  ca înainte.
- `documentatie/07`, `documentatie/34` (§57–58), `rollback/34`,
  `rollback/53-export-saga-xml/`, `rollback/54-export-saga-articole/` —
  rămân ca istoric.

## Verificare

`npx tsc --noEmit` curat pe backend (aceeași eroare preexistentă,
nelegată, în `set-stock-acasa-la-abel.ts`).

Rollback: [`rollback/59-eliminare-saga-export/README.md`](../rollback/59-eliminare-saga-export/README.md).

Lotul 3 (Analytics Umami) urmează separat.
