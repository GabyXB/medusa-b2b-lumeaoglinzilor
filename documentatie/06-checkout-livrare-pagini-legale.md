> Parte din documentația proiectului. Index complet: `documentatie/README.md`.
> Arhiva monolitică originală: `old_documentatie.md`.

## 15. Checkout: câmp „Număr" la adresă + fix preț livrare Colete Online

Simptom raportat de user: la checkout, pasul de livrare dădea **500 opac** („Error setting up
the request: An unknown error occurred.") când selecta un curier — mai ales pentru adrese din
București. Prețul apărea „NaN".

### Cauza reală (verificată apelând direct API-ul de staging Colete Online)

1. **Maparea București greșită.** Colete Online modelează fiecare **sector ca județ**
   (`countyName` = „Sectorul N", `countyCode` = „SN"), cu localitatea = „Bucuresti".
   Storefront-ul trimitea invers: `province` = „București", `city` = „Sectorul N". `/order/price`
   răspundea `HTTP 400: "The postal code is not valid for the given city, county and street
   combination"`. Cu maparea corectă (județ ← „Sectorul N", oraș ← „Bucuresti"), exact datele
   de test ale userului → **HTTP 200, 9 curieri**.
2. **Eroare opacă.** `calculatePrice` din fulfillment provider arunca `new Error(...)` — Medusa
   maschează așa ceva ca „An unknown error occurred." la 500. Acum aruncă `MedusaError`
   (mesaj user-facing) + `try/catch` pe apelul `/order/price`.
3. **Opțiuni fără preț selectabile.** `fulfillment.ts` prindea eroarea de la `/calculate` și
   păstra opțiunea cu preț nedefinit → „NaN", dar tot selectabilă → 500 la click.
4. **Spațiu la coada `COLETE_ONLINE_CLIENT_SECRET` în `.env`** → auth `401 invalid_client` la
   apel direct. `dotenv` îl taie la boot-ul Medusa, dar acum e tăiat defensiv și în `client.ts`.
   **De șters manual din `.env`.**
5. **Spații în câmpurile de adresă.** Colete Online respinge `postalCode` cu spații
   (` 022698 ` sau `022 698`) cu exact `"The postal code format is not valid for the given
   country"` — testat direct pe API. `mapAddressToRecipient` acum face `trim()` pe toate
   câmpurile + scoate toate spațiile din codul poștal.
6. **Codul poștal e validat strict** de Colete Online față de stradă/oraș/județ — un cod poștal
   greșit tastat de client dă tot 400. Nu e ceva ce se poate „repara" în mapare; se tratează
   grațios (mesaj clar, opțiune dezactivată).

### Ce s-a schimbat

**Storefront (`checkout/components`)**
- `shipping-address-form` + `billing-address-form`: câmpul „Adresă" → **„Stradă" + „Număr"**
  (ambele obligatorii). La submit se combină în `address_1` ca `"<stradă>, nr. <număr>"`
  (format pe care `splitStreetAndNumber` din backend îl parsează). Prefill din adresă salvată
  se desparte înapoi. Helper nou `src/lib/util/address.ts` (`splitStreetNumber` /
  `combineStreetNumber`); `validateAddress` primește opțiunea `splitStreet`.
- `src/lib/data/fulfillment.ts`: opțiune fără preț calculabil → `amount: null` explicit.
- `shipping/index.tsx`: opțiunile fără preț apar **dezactivate** cu „Indisponibil pentru această
  adresă"; dacă niciun curier n-are preț → mesaj „Niciun curier nu poate livra...".
- `src/lib/util/medusa-error.ts`: ramură nouă pentru `FetchError` (SDK) → propagă mesajul real.
- `messages/{en,ro}/cart-checkout.json`: chei noi (`AddressForm.street`, `.streetNumber`,
  `Shipping.unavailableForAddress`, `.priceUnavailable`, `.noCourierForAddress`).

**Backend (`modules/colete-online`)**
- `fulfillment-service.ts`: `normalizeCityCounty` (fix București sector↔județ + strip diacritice
  fără NFD, doar înlocuiri explicite), `calculatePrice` cu `MedusaError` + `try/catch` + logging
  (`logger.info` cu adresa brută și payload-ul `recipient.address`), `mapAddressToRecipient`
  face `trim()` pe toate câmpurile + scoate spațiile din `postalCode`.
- `client.ts`: `.trim()` pe `COLETE_ONLINE_CLIENT_ID` / `_SECRET`.

### Verificat

- `npx tsc --noEmit`: storefront curat; backend fără erori noi în `colete-online`.
- `npx next lint`: fără avertismente noi.
- **Live pe staging Colete Online** (`POST /order/price`): datele exacte ale userului
  (București / Sectorul 2 / Existentei 2 / 022698) cu maparea nouă → **HTTP 200**, curieri:
  Poșta Română 15.25, DragonStar 18.04, Cargus 18.21, FanCourier 19.14, FedEx 19.78, DPD 23.51,
  GLS 23.68, TNT 28.3, SameDay 30.59 RON. Adrese non-București (Cluj) mergeau deja.
- Rollback: `ROLLBACK.md` → „Câmp «Număr» la adresă + tratare «fără preț» de la Colete Online".

---

## 16. Pagini legale — Termeni & Condiții + GDPR, editabile din Admin (task 05)

Pagini „Termeni și Condiții" (`/terms-of-sale`) și „Politica de confidențialitate / GDPR"
(`/privacy-policy`) pe storefront, cu textul **editabil din Admin** și **bilingv RO/EN**.
Cele două rute erau deja referite (linkuri moarte) în `review/index.tsx` din checkout —
acum funcționează.

### Arhitectură

- **Modul backend nou `legalPage`** (`backend/src/modules/legal-page/`) — tipar identic cu
  `company`/`quote`/`approval`. Model `legal_page`: `handle` (unic: `terms` | `gdpr`),
  `title_ro/en`, `content_ro/en` (Markdown), `is_published`. Înregistrat în `medusa-config.ts`.
- **Migrație** `Migration20260827120000.ts` — creează **doar** tabelul `legal_page`. Nu atinge
  nicio tabelă existentă. Rollback = `DROP TABLE legal_page`.
- **Workflow** `src/workflows/legal-page/` — `upsertLegalPageWorkflow` (upsert după `handle`,
  cu compensare).
- **Script de seed** `backend/src/scripts/seed-legal-pages.ts` — creează rândurile `terms` +
  `gdpr` cu un **draft RO + EN** (placeholder, de completat de jurist). Idempotent, dar
  **re-rularea suprascrie** textul → se rulează o singură dată, apoi se editează din Admin.
  Rulare: `pnpm medusa exec ./src/scripts/seed-legal-pages.ts`.
- **API**:
  - Admin: `GET /admin/legal-pages`, `GET|POST /admin/legal-pages/:handle`
    (`authenticate("user")`, body validat cu Zod).
  - Store: `GET /store/legal-pages/:handle` — returnează doar paginile `is_published`.
- **Admin UI**: `backend/src/admin/routes/legal-pages/page.tsx` — item nou în sidebar
  („Pagini legale"), câte un editor per pagină cu titlu + conținut Markdown RO/EN și toggle
  „Publicată". Etichete în RO (ca restul admin-ului B2B).
- **Storefront**:
  - `src/lib/data/legal.ts` — `getLegalPage(handle)` (cache 1h prin `next`).
  - `src/modules/legal/templates/legal-page-template.tsx` — randează Markdown cu `react-markdown`
    (deja în `package.json`; **fără tabele** — nu e instalat `remark-gfm`). Alege limba din
    cookie-ul `NEXT_LOCALE` (`getLocale()`), cu fallback pe cealaltă limbă dacă un câmp e gol.
  - Rute: `src/app/[countryCode]/(main)/terms-of-sale/page.tsx` și `.../privacy-policy/page.tsx`.
  - `messages/{en,ro}/legal.json` (namespace `Legal` + adăugiri la `Footer` și `Review`),
    înregistrat în `src/i18n/request.ts`.
  - Footer: coloană nouă „Informații legale" cu cele două linkuri (grid 2→3 coloane pe desktop).
  - Checkout (`review/index.tsx`): checkbox **obligatoriu** „Am citit și sunt de acord…" care
    blochează butonul de plasare a comenzii până e bifat. **Doar client-side** — Medusa nu
    primește un flag de accept; validarea server-side rămâne pentru task 04.

### Verificat

- `npx tsc --noEmit`: storefront curat; backend fără erori noi (cele 2 erori pre-existente în
  `integration-tests` și `quote-manage` nu au legătură).
- Rollback: `ROLLBACK.md` → „Pagini legale (Termeni & GDPR) — task 05".
