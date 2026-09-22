# §27 — Modulul `fx-rate` (curs BNR) pentru „preț automat" (task 12)

Data: 2026-09-09. Task: `tasks/12-pret-automat-multi-valuta.md`.

Medusa nu are conversie valutară nativă — fiecare `currency_code` are preț
manual. Task-ul 12 adaugă un buton în Admin care, pornind de la **prețul deja
introdus** într-o monedă, completează automat celelalte monede (RON / EUR / USD)
din cursul BNR. §27 = fundația (modulul de curs). UI-ul final e în **§28**.

## 27.1 Modulul `fx-rate`

`backend/src/modules/fx-rate/` — serviciu, fără model/persistență:

- `bnr-client.ts` — fetch + parse XML BNR. **URL: `https://curs.bnr.ro/nbrfxrates.xml`**
  (nu `www.bnr.ro/...` — acela redirectează spre HTML). Aruncă eroare explicită
  dacă răspunsul are 0 tag-uri `<Rate>` (evită cache gol tăcut).
- `rounding.ts` — `roundMerchantFavoring(amount, step = 0.25)`: rotunjire **în
  sus** la pasul 0.25, pe cenți întregi (fără erori de virgulă mobilă).
  Ex.: 12.11 → 12.25 · 12.30 → 12.50 · 12.60 → 12.75 · 12.80 → 13.00.
- `service.ts` — `FxRateService`: cache in-memory 24h, `convert(amount, from, to, step=0.25)`
  pivotează prin RON, aplică `FX_MARKUP = 0.02` (+2%), rotunjește la final.
- `currencies.ts` — `AUTO_PRICE_CURRENCIES = ["ron","eur","usd"]` + tipul
  `AutoPriceCurrency`. (Era în `workflows/product`; mutat aici la curățenia din
  2026-09-09.)
- Înregistrat ca modul `fx_rate` în `backend/medusa-config.ts`.
- Teste unit: `__tests__/rounding.unit.spec.ts` + `__tests__/bnr-client.unit.spec.ts`
  (9/9 trec).

## 27.2 Istoric — ce a existat scurt și a fost șters (2026-09-09)

Prima iterație a pasului (b)+(c) a fost înlocuită integral, la cererea
owner-ului, cu butonul inline din §28. **Șterse:**

- `POST /admin/products/:id/auto-price` + `backend/src/api/admin/products/[id]/auto-price/`
- `backend/src/workflows/product/` (`compute-auto-price-proposals`,
  `apply-auto-prices`, `auto-price-product`) — folderul întreg
- widget-card `backend/src/admin/widgets/product-auto-price-widget.tsx`
  (zonă `product.details`)
- intrarea `adminProductAutoPriceMiddlewares` din `backend/src/api/admin/middlewares.ts`

Motiv: cardul apărea doar pe produse deja salvate, jos pe pagină — owner-ul
voia butonul chiar în grila de prețuri, la creare. Vezi §28.

## 27.3 Parametri (răspunsuri owner, 2026-09-08)

| Parametru | Valoare |
|---|---|
| Sursă curs | BNR (`curs.bnr.ro/nbrfxrates.xml`), cache 24h |
| Monede | RON, EUR, USD |
| Markup | +2% peste cursul BNR |
| Rotunjire | în sus, pas 0.25, în favoarea comerciantului |
| TVA | conversia se aplică pe prețul stocat (cu TVA inclus), fără schimbare de tratament |

## 27.4 Rollback

`ROLLBACK.md` → „§27" (modulul `fx-rate`) și „§28" (butonul inline).
