> Parte din documentația proiectului. Index complet: `documentatie/README.md`.
> Arhiva monolitică originală: `old_documentatie.md`.

## 13. Limba interfeței storefront (RO / EN) — mecanism i18n

**Exista deja** în proiect (dinaintea acestor task-uri), dar nu era documentat aici. E complet
separat de i18n-ul Admin (secțiunea 4).

- Bibliotecă: **`next-intl`** (v4). Config: `storefront/src/i18n/request.ts` + `storefront/src/i18n/locales.ts`.
- Limbi: **`ro`** și **`en`**; limba implicită și cookie-ul (`LOCALE_COOKIE`) sunt definite în `locales.ts`.
  Schimbarea limbii se face prin `setLocale()` (`storefront/src/lib/data/locale.ts`), care scrie cookie-ul.
- Mesajele sunt împărțite pe zone, câte un fișier JSON per zonă și per limbă:
  `storefront/messages/{en,ro}/{common,shop,cart-checkout,account}.json`.
  `request.ts` face **deep-merge pe namespace** al grupurilor (un namespace poate fi completat din
  mai multe fișiere cu chei ne-suprapuse). Namespace nou → se adaugă în ambele limbi și, dacă e
  într-un fișier grup nou, se importă în `request.ts`.
- În componente: `useTranslations("Namespace")` (client) sau `getTranslations("Namespace")` (server).

## 14. Validare date în formularele storefront (task 04)

**Cerință:** formularele să valideze formatul datelor — în special **telefon în format internațional**,
plus email, cod poștal, iar pentru **persoane juridice** CUI-ul și nr. de la Registrul Comerțului.

### Ce s-a adăugat

- **`storefront/src/lib/util/validation.ts`** (nou) — helper central de validare, pe bază de `zod`
  + **`libphonenumber-js`** (dependență nouă). Fiecare validator întoarce o **cheie de mesaj** din
  namespace-ul `Validation`, nu text — deci mesajele sunt traduse (RO/EN) prin `next-intl`.
  - Telefon: `isValidPhoneNumber` cu țară implicită `RO` → acceptă atât `+40712345678` (E.164 /
    orice țară), cât și `0712345678` (format național RO).
  - Cod poștal: reguli per țară (`RO` = exact 6 cifre; DE/FR/IT/… reguli proprii; fallback permisiv).
  - CUI: `^(RO)?\d{2,10}$`. Nr. Reg. Com.: acceptă atât formatul vechi `J40/1234/2020`, cât și
    formatul nou compact ONRC `J2020001212330` (literă J/F/C + 10–14 cifre, fără slash).
  - Scheme compuse: `validateAddress(...)`, `validateRegister(...)` — ultima **comută pe tipul de
    client** (`individual` vs `company`): CUI, nr. reg. com., adresa/orașul/codul poștal/valuta
    firmei sunt cerute doar la persoană juridică.
- **`storefront/src/modules/common/components/input/index.tsx`** — prop nou `error?: string`:
  afișează mesajul sub câmp (roșu) + `shadow-borders-error` + `aria-invalid`. Fără prop →
  comportament identic cu înainte.
- **`storefront/messages/{en,ro}/common.json`** — namespace nou `Validation`.
- Formulare cablate (validare on-blur + blocarea butonului de submit cât timp e invalid):
  - Checkout: `shipping-address-form`, `billing-address-form`, `contact-details-form`
    (+ părinții lor pentru starea `disabled` a butonului).
  - Cont: `register` (individual + company), `address-card/add-address`,
    `address-card/edit-address-modal`, `profile-card`, `company-card`.
  - Neatinse (nu au câmpuri în scope sau sunt stub): `employees-card/employee` (doar limită de
    cheltuieli + rol), `invite-employee-card` (buton „not implemented").

### Note / limitări

- Validarea e **doar client-side (UX)**. Medusa validează oricum server-side; nu e o barieră de securitate.
- La `register` persoană juridică, câmpul țării e un **nume afișat** („Romania"), nu cod ISO — deci
  codul poștal al firmei cade pe regula permisivă, nu pe cea strictă de 6 cifre. Adresele din checkout
  și din cont folosesc `country_code` real (`ro`), deci acolo regula strictă se aplică.
- La `register` persoană juridică, **CUI și nr. Reg. Com. au devenit obligatorii** (înainte formularul
  nu le cerea) — decizie asumată, o firmă fără CUI nu e validă.

### Verificat

- `npx tsc --noEmit` în `storefront/` — fără erori.
- `npx next lint` — fără avertismente noi din fișierele modificate.
- Rollback: `ROLLBACK.md` → secțiunea „Validare date input formulare storefront (task 04)".
