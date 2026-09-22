# 01 — Stoc vizibil pe website

Status: IMPLEMENTAT (2026-08-27) — de verificat live în browser

## Decizii luate
- Cantități exacte afișate public (ex: „12 în stoc").

## Ce s-a făcut
- Helper nou `storefront/src/lib/util/inventory.ts` (`getVariantStock` / `getProductStock`) —
  ține cont de `manage_inventory` și `allow_backorder`, nu doar de `inventory_quantity`.
- `storefront/src/lib/data/products.ts` — `listProducts` acum cere `inventory_quantity`,
  `manage_inventory`, `allow_backorder` (înainte lipseau → toate cardurile din listări
  arătau „0 rămase" roșu). Aceleași câmpuri adăugate și la `getProductByHandle` / `getProductsById`.
- `product-facts` (PDP) — ascunde linia de stoc pentru produse fără gestiune de stoc;
  stări „Stoc epuizat" / „Disponibil la comandă" / verde / portocaliu.
- `product-preview` (card listare) — bulină + text corecte (cantitate reală / backorder / epuizat).
- `product-variants-table` (buy box B2B) — coloană nouă „Stoc" per variantă; cantitatea
  e limitată la stocul disponibil și dezactivată pentru variantele epuizate fără backorder.
- `bulk-table-quantity` — props noi `max` / `disabled` cu clamp.
- Traduceri noi în `messages/{en,ro}/shop.json`: `stock`, `unitsAvailable`, `backorderAvailable`.
- `npx tsc --noEmit` pe storefront trece curat.
- Rollback documentat în `ROLLBACK.md` + backup-uri în `rollback/stoc-vizibil/`.

## De verificat live
- [ ] Card produs în magazin/categorie arată stocul real (nu „0").
- [ ] Produs fără gestiune de stoc — nu apare linie de stoc, fără crash.
- [ ] Tabel variante: coloana „Stoc", cantitate limitată la stoc, rând epuizat dezactivat.
- [ ] Produs cu backorder — apare „Disponibil la comandă", se poate adăuga în coș.

---
_(cerință originală mai jos)_

## Cerință
Să se vadă stocul produsului pe storefront — pe pagina de produs (PDP) și, eventual,
în listări/căutare.

## De clarificat înainte de plan
- Afișare exactă (ex: „în stoc" / „stoc redus" / cantitate exactă „12 buc")?
- Prag pentru „stoc redus"?
- Comportament când stocul e 0 (ascuns / „indisponibil" / permite backorder)?
- Se aplică și la variante, nu doar la produs?

## Zone probabile de atins
- `storefront/src/lib/data/products.ts` (aducerea `inventory_quantity` / `variants.inventory`)
- `storefront/src/modules/products/components/*` (PDP)
- eventual `storefront/src/modules/store` (listări)
