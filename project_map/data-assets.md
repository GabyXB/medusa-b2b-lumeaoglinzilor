# data-assets — date statice & assets binare

Nu conțin logică; sunt surse de date sau fișiere media. Documentate la nivel de pattern.

## `localitati-master/` — dataset localități România (șters, §65+§66)

Era un dataset extern (județe, orașe, coduri poștale RO), sursă one-shot pentru
generarea `ro-postal-codes.json` (task 19). Consumat deja, nu mai e citit de
cod la runtime. Mutat inițial (§65) din rădăcina repo-ului în
`rollback/62-curatare-predare/localitati-master/` ca backup, apoi **șters
definitiv** (§66) o dată cu tot folderul `rollback/`. Nu mai există nicio
copie în proiect — de regenerat din surse externe dacă e vreodată nevoie de
coduri poștale noi. Conținea: dump-uri SQL originale (`judete-orase.sql`,
`coduri_postale.sql`), CSV surse orașe, scriptul `generate-json.js`, JSON
generat, `readme.md`+`LICENSE`.

Derivatul consumat rămâne pe loc: `storefront/src/lib/data/ro-postal-codes.json`
(citit de `lib/data/romania-locations.ts`). Backend are separat lista de
județe în `backend/src/lib/romanian-counties.ts`.

## Assets binare — seed & media

| Cale | Rol |
|---|---|
| `backend/static/*.{png,webp,jpg}` | Imagini de produs pentru seed / demo (servite de file provider local în dev). Ephemeral pe Railway. |
| `backend/static/*.pdf` | Facturi PDF generate (ex. `factura-FCT-2026-00001.pdf`) — output runtime, nu sursă. |
| `factura-FCT-2026-00001.pdf` (rădăcină) | Exemplu de factură generată, păstrat ca referință vizuală. |
| `storefront/public/**` | Assets statice storefront (logo, favicon, og-image etc.) — servite direct de Next. |

## Fonturi embedate (nu în acest grup, dar înrudite)

`backend/src/modules/invoice/assets/dejavu-sans*.ts` — font base64 pentru PDF-ul de factură (vezi `backend-modules.md`).
