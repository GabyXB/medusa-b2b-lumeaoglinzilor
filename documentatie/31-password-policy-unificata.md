# §53 — Regulă de parolă unificată (min 8 caractere + o cifră)

Cerință: o singură regulă de parolă (minim 8 caractere + cel puțin o cifră, nimic altceva),
cu același mesaj RO peste tot, impusă real pe backend (nu doar în formular), plus rezolvarea
bug-ului "parola a apărut într-o breșă de securitate" din Admin. Detalii tehnice complete +
pași de revert: `rollback/49-password-policy-unificata.md`.

## Sursă unică de adevăr

- `backend/src/lib/password-policy.ts` — `PASSWORD_MIN_LENGTH = 8`, `PASSWORD_DIGIT_REGEX`,
  `PASSWORD_ERROR_RO = "Parola trebuie să aibă minim 8 caractere și cel puțin o cifră."`,
  `isValidPassword()`.
- `storefront/src/lib/util/password-policy.ts` — mirror identic (repo-ul nu are pachet
  partajat între `backend/` și `storefront/`, sunt două servicii separate cu `package.json`
  proprii — vezi structura repo din `CLAUDE.md`).

## Enforcement real pe backend

Decizie importantă: **nu** s-a creat un auth provider custom care suprascrie
`@medusajs/medusa/auth-emailpass`. Verificat direct în documentația Medusa + issue-uri
oficiale (`medusajs/medusa#8542` — "Unable to override default emailpass auth provider
module"): providerul `emailpass` e hardcodat mereu primul în lista de provideri injectați,
deci un provider custom cu același id nu îl înlocuiește fiabil pentru rutele core de
register/update. Risc de fragilitate confirmat, nu presupunere.

În loc, s-a folosit pattern-ul documentat oficial: middleware de proiect atașat direct pe
matcher-ul rutelor CORE (`backend/src/api/auth/middlewares.ts`), pentru
`POST /auth/customer/emailpass/register` și `POST /auth/customer/emailpass/update`
(folosit de pagina de reset cu token). Middleware-ul de proiect rulează înaintea
handler-ului core, indiferent dacă acesta are deja validare proprie — ruta `register` nu
avea NICIO validare de parolă pe server înainte de această schimbare (trecea `req.body` brut
la Auth Module), iar `update` verifica doar tokenul, nu conținutul parolei.

Notă de implementare: `zodValidator` (wrapper-ul framework-ului) forțează `.strict()` pe
orice schemă, indiferent cum e declarată, deci schema trebuie să enumere explicit toate
câmpurile din body (altfel eroare "Unrecognized fields"). Regula de parolă e exprimată ca
`.refine(isValidPassword, PASSWORD_ERROR_RO)` (nu `.min()+.regex()`) — formatorul de erori al
framework-ului își construiește singur mesajul pentru issue-uri `too_small`/`too_big`,
ignorând mesajul custom dat la `.min()`; `.refine()` produce un issue `custom`, care respectă
mesajul dat.

## Celelalte fluxuri

- **Setare manuală din Admin** (`POST /admin/customers/:id/set-password`) — schema
  `AdminSetCustomerPassword` (`backend/src/api/admin/customers/validators.ts`) trecută de la
  `min(12)` fără cifră la regula unificată (min 8 + cifră); `max(200)` păstrat ca plafon
  anti-DoS. Widget-ul Admin (`customer-account-actions-widget.tsx`) reutilizează
  `isValidPassword`/`PASSWORD_ERROR_RO` din `backend/src/lib/password-policy.ts` (import
  relativ, aceeași sursă, nu o a treia implementare) + text regulă vizibil sub câmp.
- **Register client** (storefront, formular comun individual/firmă) —
  `storefront/src/modules/account/components/register/index.tsx`: validare live (`onBlur`) +
  text regulă permanent sub câmp, ca restul câmpurilor din formular.
  `storefront/src/lib/util/validation.ts` — `validatePassword()` nou, folosit de
  `validateRegister()`.
- **Reset parolă cu token** —
  `storefront/src/modules/account/components/reset-password-form/index.tsx`: convertit din
  input necontrolat (doar `name`, citit din `FormData` la submit) în input controlat, cu
  validare live + text regulă + buton dezactivat dacă parola nu respectă regula.
- **Schimbare parolă din cont client (loggat)**: **nu există** — Medusa 2.19 a restricționat
  `/auth/customer/emailpass/update` să accepte doar token-uri de reset single-use, nu un
  bearer de sesiune (vezi comentariul deja existent în `customer.ts`, task 24 Partea B,
  amânat). Secțiunea „Securitate" din cont doar retrimite link-ul de reset, care trece prin
  aceeași rută `update` acoperită de regula unificată. Nu s-a creat o funcționalitate nouă.
- Nu există flux de invite pentru angajați cu parolă proprie de setat (verificat, zero hit-uri).

## Bug-ul "parola a apărut într-o breșă de securitate"

Sursă identificată: `backend/src/lib/hibp.ts` — client hand-rolled pentru Have I Been Pwned
(Pwned Passwords, API k-anonymity, `https://api.pwnedpasswords.com/range/<prefix>`, fail-open
la eroare). Cod 100% al proiectului, nicio dependență npm — verificat `package.json` +
`node_modules/@medusajs/{auth-emailpass,dashboard,medusa}` (zero hit-uri "pwned"/"breach" în
Medusa core). Singurul consumator: `backend/src/api/admin/customers/[id]/set-password/route.ts`.
**Șters complet** (fișier + apel + import), nu doar dezactivat — clientul poate seta acum
orice parolă care respectă regula unificată, fără verificare externă de breșe.

## Traduceri (storefront)

Chei noi: `Validation.invalidPassword` (`messages/{ro,en}/common.json`, folosit de
`validatePassword()` prin `useTranslations("Validation")`, la fel ca restul validatorilor din
`validation.ts`), `Register.passwordRule` și `ResetPassword.passwordRule`
(`messages/{ro,en}/account.json`, textul regulii afișat permanent sub câmp).

## Verificare

`tsc --noEmit` curat (backend + storefront, o eroare preexistentă nelegată), `next lint`
curat (2 warning-uri preexistente nelegate), `pnpm build` storefront cu succes complet.
Testat live prin `curl` direct pe API (fără storefront, pe serverul de dev deja pornit):
register și update resping parolă <8 caractere și parolă fără cifră cu mesajul unificat,
acceptă parolă 8+ cu cifră; verificat separat că respingerea pe parolă și respingerea pe
token (reset) sunt independente (niciuna nu ocolește cealaltă). Setarea manuală din Admin —
**verificată live de owner** (inclusiv bug-ul de breșă, confirmat rezolvat: se poate seta
orice parolă care respectă regula). Task încheiat, 2026-09-21.
