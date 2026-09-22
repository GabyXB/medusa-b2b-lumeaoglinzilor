# §23 — Autocomplete județ/oraș + bloc/scară/etaj/apartament + cod poștal (task 19)

Data: 2026-09-08. Task: `tasks/19-search-autocomplete-judet-oras.md`.

Bară de căutare cu autocomplete la checkout pentru județ/oraș (doar România), plus
patru câmpuri noi de adresă (Bloc, Scară, Etaj, Apartament) și auto-completare a
codului poștal la alegerea localității. Aplicat în checkout (shipping + billing) și
în cartea de adrese din cont.

## 23.1 Ce exista deja (nu s-a reinventat nimic)

Județele/localitățile RO erau deja un dataset static în
`storefront/src/lib/data/romania-locations.ts` (41 județe, ~13k localități,
sursă „localitati-master"), folosit de `ProvinceSelect`/`CitySelect` — dar ca
`<select>` nativ, nu autocomplete. Integrarea Colete Online (curier, §8/§8b)
accepta deja `block`/`entrance`/`floor`/`apartment` separat în schema ei de adresă
(`OrderAddressObject.address`, `backend/src/modules/colete-online/client.ts`), doar
că `mapAddressToRecipient()` nu le popula niciodată — bagă tot `address_2` într-un
singur `additionalInfo`. Verificat live (2026-09-08): API-ul Colete Online
(`searchCity`) **nu** întoarce cod poștal per localitate — de-acolo dataset-ul nou.

## 23.2 Dataset cod poștal

`localitati-master/coduri_postale.sql` (55.123 rânduri, sursă separată de
dataset-ul de localități, `judet`+`localitate`+`codpostal`, uneori cu detaliu de
stradă) a fost redus la o mapare `{cod_județ}|{localitate_normalizată}` → cod
poștal principal (cel mai frecvent), scrisă în
`storefront/src/lib/data/ro-postal-codes.json` (13.348 intrări, 99.7% acoperire
față de cele ~13k localități din `romania-locations.ts`).

București e caz special: dump-ul nu are rânduri per-localitate pentru București,
ci doar rânduri per-stradă sub `Sector1`..`Sector6` — au fost agregate (codul cel
mai frecvent per sector) și cheile aliniate la convenția deja folosită de
`romania-locations.ts` (`"Sectorul 1"`..`"Sectorul 6"` ca „oraș" în județul
„București"), NU la convenția proprie a Colete Online (care modelează sectorul ca
**județ**, vezi `normalizeCityCounty` §8b — cele două nomenclaturi sunt
independente și nu trebuie confundate).

```ts
// storefront/src/lib/data/romania-locations.ts
export function getPostalCodeForCity(
  province?: string | null,
  city?: string | null
): string | undefined {
  if (!province || !city) return undefined
  const county = ROMANIA_COUNTIES.find((c) => c.name === province)
  if (!county) return undefined
  const key = `${county.code}|${normalizeForSearch(city)}`
  return (postalCodesByLocality as Record<string, string>)[key]
}
```

Suficient de sigur ca sugestie: la alegerea orașului, formularul **suprascrie**
codul poștal cu valoarea găsită, dar câmpul rămâne liber editabil (multe localități
au de fapt mai multe coduri poștale valide).

## 23.3 Combobox generic (diacritics-insensitive)

`storefront/src/lib/util/diacritics.ts` — normalizare pentru matching, nu pentru
afișare (etichetele din UI rămân cu diacritice, ex. „Cod poștal", „Județ"):

```ts
export function normalizeForSearch(value: string): string {
  return stripDiacritics(value).toLowerCase().replace(/[^a-z0-9]+/g, "")
}
```

`storefront/src/modules/common/components/combobox/index.tsx` — wrapper peste
`Combobox` din `@headlessui/react` (deja folosit în proiect pentru `Listbox`,
vezi `address-select`). Filtrare cu `normalizeForSearch`, dar **nu validează
strict**: utilizatorul poate scrie orice, selecția dintr-o sugestie doar
normalizează diacriticele. Randează un `name` pe `<Combobox>` (hidden input
automat), deci merge și cu submit necontrolat (`FormData`), nu doar cu state
React controlat.

`ProvinceSelect`/`CitySelect` au fost rescrise peste acest `Combobox` — interfața
publică s-a schimbat din `onChange(event)` (native select) în
`onChange(value: string)`, actualizat în toate cele 4 locuri care le foloseau
(`shipping-address-form`, `billing-address-form`, `edit-address-modal`,
`add-address`).

## 23.4 Bloc / Scară / Etaj / Apartament

Medusa nu are câmpuri dedicate pentru astea — doar `address_1`/`address_2` libere
(ca și „Strada"/"Număr", vezi §15). S-a ales același tipar: patru inputuri în
formular, combinate live într-un `address_2` ascuns, cu un format fix
parsabil simetric pe backend (`storefront/src/lib/util/address.ts`):

```ts
export function combineAddress2(parts: Partial<Address2Parts>): string {
  const segments: string[] = []
  if (parts.block?.trim()) segments.push(`Bl. ${parts.block.trim()}`)
  if (parts.entrance?.trim()) segments.push(`Sc. ${parts.entrance.trim()}`)
  if (parts.floor?.trim()) segments.push(`Et. ${parts.floor.trim()}`)
  if (parts.apartment?.trim()) segments.push(`Ap. ${parts.apartment.trim()}`)
  return segments.join(", ")
}
```

Pe backend, `mapAddressToRecipient()` (`colete-online/fulfillment-service.ts`)
apela `splitAddress2()` (aceeași etichete/regex, comentate explicit „keep in sync")
și trimite fiecare bucată pe câmpul ei separat către Colete Online, în loc de tot
`address_2` într-un singur `additionalInfo`:

```ts
address: {
  // ...
  block: address2.block || undefined,
  entrance: address2.entrance || undefined,
  floor: address2.floor || undefined,
  apartment: address2.apartment || undefined,
  additionalInfo: address2.leftover || undefined,
},
```

`leftover` = orice text din `address_2` care nu se potrivește pe niciuna dintre
etichete (ex. adrese salvate înainte de această schimbare, cu note libere) —
nu se pierde, ajunge tot ca `additionalInfo`.

Cartea de adrese din cont (`edit-address-modal.tsx`, `add-address.tsx`) avea un
singur câmp liber „Apartament, bloc, etc." (`address_2`) — înlocuit cu aceleași
4 inputuri + un `<input type="hidden" name="address_2">` combinat, ca să rămână
un singur payload trimis către server action-urile existente
(`updateCustomerAddress`/`addCustomerAddress` din `lib/data/customer.ts`, care
citesc `formData.get("address_2")` neschimbat).

## 23.5 Validare

Autocomplete = doar UX, nu validare strictă: niciun câmp (județ, oraș, bloc,
scară, etaj, apartament) nu e verificat împotriva unui nomenclator. Bloc/Scară/
Etaj/Apartament sunt opționale (fără `required`), la fel ca `address_2` înainte.

## 23.6 Rollback

`ROLLBACK.md` → „Task 19 — Autocomplete județ/oraș + bloc/scară/etaj/apartament +
cod poștal". Backup-uri în `rollback/19-search-autocomplete-judet-oras/`
(vezi și `README.md` din acel folder pentru fișierele noi / modificările aditive
care nu au backup integral).
