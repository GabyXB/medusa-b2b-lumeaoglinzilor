# 02 — Căutare specifică pe categorie

Status: TODO (needeschis)

## Cerință
Caracteristicile / filtrele de căutare a unui produs să fie specifice categoriei
curente, nu un set generic global.

## De clarificat înainte de plan
- Filtrele vin din atributele produsului, din metadata, sau din opțiuni de variantă?
- Se definesc manual per categorie (config) sau se derivă automat din produsele categoriei?
- Provider de search actual (Medusa default / Meilisearch / Algolia)?

## Zone probabile de atins
- `storefront/src/modules/store` + componentele de filtrare/refinement
- `storefront/src/lib/data/categories.ts` / `products.ts`
- posibil config nou pe categorie în backend (metadata categorie sau modul custom)
