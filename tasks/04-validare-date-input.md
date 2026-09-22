# 04 — Validare date de input

Status: **IMPLEMENTAT** (2026-08-27) — de verificat live pe storefront.

## Cerință
Formularele de pe storefront să valideze inputul. Exemplu dat: câmp „număr de
telefon" acceptă doar un număr de telefon valid. De extins la email, cod poștal etc.

## Decizii (confirmate cu user)
- Telefon: **format internațional** (`libphonenumber-js`, țară implicită RO → merge și `07xxxxxxxx` și `+40...`).
- Scope: **toate** formularele relevante (checkout + cont).
- Abordare: **helper `zod` comun + erori inline** în componenta `Input`.
- Mesaje eroare: **RO + EN**, prin mecanismul `next-intl` existent (namespace nou `Validation` în `common.json`).
- **Două tipuri de client**: `validateRegister` comută pe `individual` / `company` — CUI + nr. Reg. Com.
  + adresa firmei cerute doar la persoană juridică.

## Ce s-a livrat
- `storefront/src/lib/util/validation.ts` (nou) — validatori + scheme compuse.
- `storefront/src/modules/common/components/input/index.tsx` — prop `error?: string`.
- `storefront/messages/{en,ro}/common.json` — namespace `Validation`.
- Checkout: `shipping-address-form`, `billing-address-form`, `contact-details-form` (+ părinți).
- Cont: `register`, `address-card/add-address`, `address-card/edit-address-modal`, `profile-card`, `company-card`.
- Detalii complete: `documentatie.md` secțiunile 13 (mecanism i18n storefront) + 14 (validare).
- Rollback: `ROLLBACK.md` → „Validare date input formulare storefront (task 04)".

## De verificat live
- [ ] Checkout adresă livrare: telefon `123` → buton blocat + mesaj; `0712345678` / `+40712345678` → OK.
- [ ] Cod poștal RO `1234` → eroare; `123456` → OK.
- [ ] Register persoană juridică: CUI gol → eroare; persoană fizică → CUI necerut.
- [ ] Comutare limbă RO/EN → mesajele de eroare se traduc.
- [ ] `cd storefront && pnpm build` trece.

## Limitări cunoscute (vezi documentatie.md §14)
- Validare doar client-side (UX); Medusa validează server-side oricum.
- La `register` company, țara e nume afișat, nu cod ISO → codul poștal al firmei cade pe regula permisivă.
- CUI + nr. Reg. Com. au devenit obligatorii la înregistrare persoană juridică (înainte nu erau).
