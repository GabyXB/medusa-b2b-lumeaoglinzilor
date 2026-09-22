# 13 — Alegere tip client la Register (persoană fizică / juridică)

Status: **DONE** (2026-09-14, corectat status stale). Fluxul complet există în register:
radio Persoană fizică / Persoană juridică → la persoană juridică se creează automat
`Company` + `Employee` (`is_admin: true`) prin `finishSignup` (`storefront/src/lib/data/customer.ts`).
Nota veche „PARKED — doar adminul își creează cont" nu mai reflectă realitatea codului;
register public de firme e activ.

## Cerință
La înregistrare, clientul alege tipul: **Persoană fizică** (normal person) sau
**Persoană juridică** (Companie). Formularul și câmpurile cerute se adaptează.

## Jurnal
- **2026-09-07:** fix — `validateRegNumber` respingea formatul nou ONRC (`J2020001212330`,
  fără slash), deci înregistrarea de firmă era blocată (buton dezactivat). Acum acceptă
  ambele formate. Vezi `rollback/13-bugfixes-regcom-cui.md`.

- **2026-09-07 (2):** fix admin — CUI + Nr. Reg. Com. nu se afișau / nu se puteau edita
  la companie în Admin (`adminCompanyFields` nu le includea; formularul nu avea input-uri).
  Rezolvat. Vezi `rollback/13-bugfixes-regcom-cui.md`.

- **2026-09-14:** flux complet confirmat DONE (register persoană juridică → Company +
  Employee admin automat). La verificare au ieșit 3 goluri, toate rezolvate în aceeași
  sesiune:
  - **IBAN opțional + „Plătitor de TVA" (da/nu)** — nu existau deloc (nici pe modelul
    `Company`, nici în formular). Adăugate: `iban` (text, nullabil) și `is_vat_payer`
    (boolean, default `false`) pe modelul `Company` + migrație, validatoare Zod (store+admin),
    tipuri (backend + storefront), `adminCompanyFields`, formularul din Admin
    (`company-form.tsx`), formularul de register (câmp IBAN + checkbox), validare IBAN RO
    client-side (`validateIban`, opțională — doar dacă e completat).
  - **Adresa companiei** — confirmat: un singur câmp generic `address` pe `Company`
    (fără distincție explicită sediu/livrare); nu are legătură cu adresele de livrare
    din checkout (acelea sunt pe `Customer`, separate). Rămâne așa — e de facto adresa
    fiscală/sediu, nu era nevoie de un câmp separat.
  - **Corelare cu factura** — confirmat lipsă: `generate-invoice.ts` lua CUI-ul din
    `order.metadata.customer_cui`, complet deconectat de `vat_number` din `Company`.
    Fixat: pasul preia acum `Company` legată de comandă prin link-ul `order-company`
    (existent) și folosește `company.vat_number` (fallback pe `order.metadata.customer_cui`
    dacă nu există companie legată) + `company.registration_number`, afișate pe factura
    PDF sub „Client" (alături de CUI, la fel ca la „Furnizor").

  Detalii + fișiere + backup: `rollback/33-company-iban-tva-invoice-corelare.md`.

## Context existent
- Task 04 a introdus deja `validateRegister` cu comutare `individual` / `company`
  (CUI + nr. Reg. Com. + adresa firmei obligatorii la persoană juridică) — inclusiv
  validare client-side.
- Modulul B2B `company` + link `employee-customer` există deja în backend, folosit de
  fluxul de register.

## Zone atinse
- Storefront: `src/modules/account/components/register/index.tsx`, `src/lib/data/customer.ts`,
  `src/lib/util/validation.ts`, `src/types/company/{http,module}.ts`, `messages/{en,ro}`
- Backend: `src/modules/company/models/company.ts` + migrație, `src/types/company/{http,module}.ts`,
  `src/api/{store,admin}/companies/validators.ts`, `src/api/admin/companies/query-config.ts`,
  `src/admin/routes/companies/components/company-form.tsx`,
  `src/workflows/invoice/steps/generate-invoice.ts`, `src/modules/invoice/pdf.ts`
- Link `src/links/order-company.ts` (existent, folosit acum și de generarea facturii)
