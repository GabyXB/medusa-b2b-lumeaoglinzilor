# 27 — Buton „Ai introdus e-mailul greșit?" pe pagina de cod (înregistrare)

Status: **DONE (2026-09-12)**, verificat live cu flux complet (email temporar real,
cod primit + confirmat, cont + companie create). Desprins din `ramas.md` (sesiunea
2026-09-10), item 3. Implementat pe ecranul de cod inline din `register/index.tsx`
(nu componenta separată `verify-email-pending`, care e un gate diferit pentru clienți
deja logați dar neverificați). „Țara" = `company_country` (singurul dropdown de țară
existent, doar la persoană juridică) — corectabil direct pe ecranul de cod, fără să
redeclanșeze înregistrarea. Detalii + bug găsit (lipsă România din `company_country`,
neatins, task separat de deschis dacă e nevoie): `rollback/28-alerte-telegram-i.md`
§„Task 27".

## Scop
Pe ecranul unde se cere codul de verificare (după register), utilizatorul să poată:
- **modifica emailul** — buton „Ai introdus e-mailul greșit?" → înapoi la pas + retrimite cod;
- **modifica țara** — același tip de corecție inline.

## Context
Fluxul `email-code-verification` (TTL 600s) din backend + ecranul de cod din storefront:
`storefront/src/modules/account/components/verify-email-pending/index.tsx`
(+ `register/index.tsx`, `lib/data/customer.ts`, `account/layout.tsx`).

Acum, dacă greșești emailul sau țara, ești blocat pe ecranul de cod — nu există cale de
întoarcere fără să părăsești fluxul (refresh / navigare manuală).

## De implementat
- Buton „înapoi la register" / „modifică emailul" pe `verify-email-pending` → revine la pasul
  de register cu datele completate (email editabil), fără să piardă restul formularului.
- Retrimitere cod după modificare (reutilizează acțiunea existentă de trimitere cod din
  `lib/data/customer.ts`).
- Aceeași corecție pentru țară (dacă țara aleasă afectează regiunea/verificarea).

## Fișiere probabile
- `storefront/src/modules/account/components/verify-email-pending/index.tsx`
- `storefront/src/modules/account/components/register/index.tsx`
- `storefront/src/lib/data/customer.ts`
- `storefront/messages/{ro,en}/account.json` (chei noi pentru buton + mesaj)

## Legătură
Independent — nu depinde de alt task.
