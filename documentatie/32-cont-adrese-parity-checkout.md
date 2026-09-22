# §54 — Formularul de adrese din cont aliniat la câmpurile de la checkout

Cerință: formularul de la `/account/addresses` (adăugare + editare adresă) să aibă
aceleași câmpuri ca la checkout, ca să nu apară probleme la query-ul de comenzi online
(în special parsarea adresei pentru AWB Colete Online). Detalii tehnice complete + pași
de revert: `rollback/50-cont-adrese-parity-checkout.md`.

## Ce s-a schimbat

Checkout desparte adresa în `street` + `street_number` (câmpuri separate în UI) și le
combină în `address_1` ca `"<stradă>, nr. <număr>"` (`combineStreetNumber`,
`storefront/src/lib/util/address.ts`) — format pe care backend-ul
(`colete-online/fulfillment-service.ts`, `splitStreetAndNumber`) îl parsează fiabil
pentru AWB. Formularul din cont avea un singur câmp liber `address_1`, completat de mână
de client, fără nicio garanție că respectă acest format — risc real de eroare/parsare
greșită la o comandă plasată cu o adresă salvată din cont.

**Notă (feedback owner)**: CUI și Nr. Reg. Com. **nu** au fost adăugate pe formularul de
adresă — ele există deja la nivel de profil companie (`company-card/index.tsx`, câmpurile
`vat_number`/`registration_number`, editabile de company-admin), nu per-adresă. Nu s-a
duplicat această informație.

Modificat:

- `storefront/src/modules/account/components/address-card/add-address.tsx` +
  `edit-address-modal.tsx`:
  - `address_1` desfăcut în `street` + `street_number` (câmp `address_1` trimis ca hidden
    input, combinat cu `combineStreetNumber`), la fel ca `shipping-address-form` de la
    checkout.
  - Telefon devenit obligatoriu (`required`), aliniat la checkout.
  - Validare trecută de la un switch ad-hoc (`validateField`) la funcția unică
    `validateAddress()` (`storefront/src/lib/util/validation.ts`, mod `splitStreet: true`)
    — aceeași folosită de `shipping-address-form`.
  - Butonul de salvare (`SubmitButton`) dezactivat cât timp există erori de validare, ca
    la checkout.
- `storefront/src/lib/data/customer.ts` — `addCustomerAddress`/`updateCustomerAddress`
  combină acum `street`+`street_number` din `FormData` în `address_1` înainte de a trimite
  la SDK (`sdk.store.customer.createAddress`/`updateAddress`).
- `storefront/messages/{ro,en}/account.json` — chei noi `AddressForm.street` /
  `AddressForm.streetNumber`.

Nu s-a atins: `company` (nume firmă) — rămas câmp simplu, ca înainte; câmpurile
Bloc/Scară/Etaj/Apartament (`address_2`) erau deja aliniate cu checkout dintr-o schimbare
anterioară (task 19, §23); provincia/orașul (`ProvinceSelect`/`CitySelect` cu autofill cod
poștal) erau deja identice.

**Bug conex găsit la testare (fixat tot aici)**: după testarea în producție, warning React
„A component is changing from uncontrolled to controlled" pe `Listbox` din
`storefront/src/modules/checkout/components/address-select/index.tsx` (selectorul de adresă
salvată la checkout) — preexistent, nelegat de schimbările de mai sus (apare oricând
`selectedAddress?.id` trece de la `undefined` la un id găsit, după ce
`shipping-address-form` își populează adresa din coș via `useEffect`, la orice client cu
adrese salvate). Fix: `value={selectedAddress?.id}` → `value={selectedAddress?.id ?? ""}`.

## Verificare

`npx tsc --noEmit` curat pe storefront. `npx next lint` — doar cele 2 warning-uri
preexistente nelegate (`cart-context.tsx`, `cart-drawer/index.tsx`). `pnpm build` storefront
— succes complet, inclusiv pagina `/[countryCode]/account/addresses`. Testare live (adăugare
adresă nouă + editare adresă existentă din cont, verificare că `address_1` salvat respectă
formatul `"stradă, nr. X"` și că o comandă plasată cu acea adresă generează corect AWB) —
de verificat manual de owner.
