# 20 — Promoții, campanii, vouchere

Status (2026-09-08): coduri voucher, reduceri automate pe prag și reducere per produs
(Price List) erau deja funcționale din Medusa B2B Starter, fără cod nou. Banner campanie
activă pe homepage **IMPLEMENTAT**, de verificat live. Detalii: `documentatie/12-promotii-campanii-banner.md`
(§24), rollback: `rollback/20-promotii-campanii-vouchere/`.

## Cerință
Implementare promoții / campanii / vouchere (coduri de reducere).

## Context Medusa
- Medusa 2.x are **modul nativ Promotions** + **Campaigns** (buget, dată start/stop):
  - reduceri procentuale / fixe, pe cart sau pe items (reguli pe produs/colecție/tip/tag),
  - „buy X get Y", praguri minime, coduri promo (`code`) sau automate,
  - limită de utilizări totală + per client.
- Admin UI pentru promoții/campanii există deja în dashboard-ul standard.
- Ce lipsește de obicei = **UI-ul din storefront** pentru aplicarea codului + afișare.

## De clarificat înainte de plan
- Tipuri dorite: cod voucher la checkout, reduceri automate (ex: -10% la peste 500 RON),
  campanii pe perioadă (Black Friday), reduceri B2B pe companie/grup de clienți?
- Afișare: câmp „cod promoțional" în cart + checkout; badge preț tăiat pe PDP/listing;
  banner campanie pe homepage?
- Interacțiune cu B2B: promoțiile se combină cu prețuri negociate / quote-uri (task 03)?
  Spending limits se aplică pe total redus sau brut?
- TVA: reducerea se aplică pe prețul cu/fără TVA (vezi `critici_remediation`).

## Zone probabile de atins
- Storefront: `src/lib/data/cart.ts` (`applyPromotions`/`updateCart`), `src/modules/cart/*`,
  `src/modules/checkout/*`, componentă `DiscountCode`, afișare `promotions` pe cart summary
- Storefront listing/PDP: afișare preț original vs. redus (`calculated_price`)
- Backend: în general nimic custom; eventual reguli de segment client B2B, hook pe cart
- `messages/{en,ro}` — namespace `promotions`
- Corelare cu task 03 (quotes) și hooks-urile B2B din `src/workflows/hooks/`
