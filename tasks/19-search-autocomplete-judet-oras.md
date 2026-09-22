# 19 — Bară de search cu autocomplete pentru județ și oraș

Status: DONE (2026-09-08). Vezi `documentatie/11-autocomplete-adresa-cod-postal.md` (§23),
`ROLLBACK.md` → „Task 19".

## Cerință
Bară de căutare cu autocomplete la introducerea județului și orașului.

## De clarificat înainte de plan
- Unde apare: la checkout (adresă livrare/facturare) sau pe o pagină de tip
  „găsește punct de livrare / magazin", sau ambele?
- Doar RO (43 județe + localități) sau și alte țări?
- Sursă date localități: dataset static în repo (JSON județe→localități RO, ~13k localități),
  sau API extern (ex: nomenclator SIRUTA / API curier)?
  Recomandare: **dataset static** (fără dependență de rețea, rapid, offline).
- Autocomplete = doar UX (input liber cu sugestii) sau validare strictă (județ/oraș trebuie
  să existe în nomenclator)?
- Cod poștal: auto-completare la alegerea localității? (multe localități au 1 cod principal)
- Interacțiune cu task 04 (validare adresă) și task 15 (curier).

## Zone probabile de atins
- `storefront/src/lib/data/ro-localities.json` (nou, dataset) + util de căutare/normalizare diacritice
- `storefront/src/modules/common/components/*` — component `AddressAutocomplete` (combobox)
- `storefront/src/modules/checkout/components/shipping-address-form` / `billing-address-form`
- Eventual `storefront/src/modules/account/.../address-card`
- i18n `messages/{en,ro}`

## Note
- Medusa `Region`/`Country` acoperă doar țara; județ/oraș sunt câmpuri libere pe adresă
  (`province`, `city`) — nomenclatorul e responsabilitatea storefront-ului.
