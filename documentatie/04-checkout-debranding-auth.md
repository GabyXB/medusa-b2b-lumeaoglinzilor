> Parte din documentația proiectului. Index complet: `documentatie/README.md`.
> Arhiva monolitică originală: `old_documentatie.md`.

## 9. Guest checkout — fix real buton „Checkout" din coș (Faza 3 din `roadmap.md`)

Raportat direct de utilizator: „am ceva deja în coș și tot mă pune să mă loghez ca să merg la checkout". Auditul de cod inițial (rute, hook-uri B2B, middleware) nu găsise niciun blocaj — corect, dar incomplet: nu verificase **butonul „Checkout" din coș**, care e de fapt punctul real de blocaj.

### Cauza

Două fișiere aveau un gate explicit pe `customer`, care trimitea la `/account` (login) în loc de `/checkout`:
- `storefront/src/modules/cart/templates/summary.tsx` — `checkoutButtonLink = customer ? checkoutPath : "/account"`, text buton „Log in to Checkout".
- `storefront/src/modules/cart/components/cart-drawer/index.tsx` — aceeași logică (`checkoutPath`), text buton „Log in to checkout".

Era o decizie deliberată din starter-ul B2B original (presupune cumpărători = angajați logați ai unei companii), dar contrazice cerința de guest checkout.

### Fix

Ambele fișiere — link-ul de checkout nu mai depinde de `customer`, merge direct la `checkoutPath`; textul butonului rămâne „Checkout"/„Secure Checkout" indiferent de starea de login (doar „Spending Limit Exceeded" mai poate schimba textul, pentru clienți B2B cu limită depășită). Backup în `rollback/guest-checkout-cart-button/`.

### Verificat live (Chrome, sesiune fără login)

Adăugat produs în coș (webcam, €59) → click „Secure Checkout" din drawer → aterizare pe `/checkout?step=shipping-address`, formular „Shipping Address" complet funcțional. Singurul indiciu de login e un banner „Log in for faster checkout", nu un blocaj. `npx tsc --noEmit` — fără erori noi.

**Notă, nu e bug, e Faza 4 neimplementată încă:** pasul de plată afișează „Select a payment method" fără nicio opțiune reală — normal, niciun payment provider nu e configurat în `medusa-config.ts` (vezi roadmap.md Faza 4). Guest checkout-ul e „deblocat" până la pasul de plată; finalizarea completă a comenzii rămâne condiționată de Faza 4.

Rollback: vezi `ROLLBACK.md`, secțiunea „Guest checkout - cart 'Checkout' button fix".

## 10. Storefront — eliminare elemente de auto-reclamă (Medusa/Next.js/Deploy to Cloud)

Cerut de utilizator: eliminarea tuturor widget-urilor rămase din starter-ul Medusa care fac reclamă platformei în sine, nu magazinului.

### Eliminat

- Bannerul negru de sus, pe orice pagină: „Build your own B2B store with this starter: Deploy to Medusa Cloud" (`(main)/layout.tsx`).
- Butonul „Github Repository" din hero-ul paginii principale (`home/components/hero/index.tsx`).
- Coloana „Medusa" din footer (link-uri GitHub / Documentation / Source code) — grid-ul footer-ului a fost ajustat de la 3 la 2 coloane (`layout/templates/footer/index.tsx`).
- Widget-ul „Powered by Medusa & Next.js" — apărea de două ori (footer + subsolul paginii de checkout). Componenta `medusa-cta` și iconițele ei (`medusa.tsx`, `nextjs.tsx`) au fost șterse complet, fiind neutilizate în altă parte.

Backup complet la toate cele 7 fișiere atinse (4 modificate + 3 șterse) în `rollback/storefront-debranding/`.

### Lăsat neatins, intenționat (nu e „reclamă", e denumire placeholder)

Trei locuri conțin încă „Medusa" ca text vizibil, dar sunt denumirea magazinului/site-ului însuși, nu linkuri promoționale — schimbarea lor înseamnă o decizie de branding (ce nume punem în loc), nu o simplă ștergere:
- „Medusa Store" — logo text în footer + copyright.
- „Medusa B2B Starter" — titlu în header-ul principal și în header-ul de checkout.
- „I agree to Medusa's Terms of Sale / Privacy Policy" — în pasul de review din checkout (`checkout/components/review/index.tsx`); link-urile propriu-zise duc la rute interne (`/terms-of-sale`, `/privacy-policy`), doar cuvântul „Medusa's" e placeholder.

De revenit cu un nume real de magazin dacă se dorește și înlocuirea acestora.

### Verificat

- `npx tsc --noEmit` — fără erori.
- Live în Chrome: homepage fără banner și fără butonul GitHub; footer fără coloana Medusa și fără „Powered by"; pagina de checkout fără „Powered by" la subsol.

Rollback: vezi `ROLLBACK.md`, secțiunea „Storefront de-branding".

## 11. Cod de verificare email la înregistrare + recuperare parolă (SMTP)

Cerut de utilizator: cod de verificare trimis pe email la înregistrare, plus „Ai uitat parola?" funcțional. Necesita un provider real de email — nu exista niciunul configurat (doar `notification-local`, care doar loghează în consolă).

### Email (SMTP) — fundația

- Provider nou, custom: `backend/src/modules/smtp-notifications` (Nodemailer), înregistrat ca modul `NOTIFICATION` în `medusa-config.ts`, canal `email`.
- Variabile noi în `backend/.env`:
  ```env
  SMTP_HOST=smtp.gmail.com
  SMTP_PORT=587
  SMTP_SECURE=false
  SMTP_USER=
  SMTP_PASS=
  SMTP_FROM=
  STOREFRONT_URL=http://localhost:8000
  ```
  Momentan configurat pentru Gmail (necesită un „App Password" de 16 caractere, generat după activarea 2FA pe contul Google — **nu** parola normală de Gmail). `SMTP_USER`/`SMTP_PASS`/`SMTP_FROM` sunt goale, trebuie completate manual. Schimbarea la un domeniu propriu mai târziu înseamnă doar schimbarea acestor variabile, fără modificări de cod.
- Template-uri simple HTML inline în `backend/src/modules/smtp-notifications/templates.ts` (cod de verificare, resetare parolă).

### Cod de verificare la înregistrare

S-a folosit sistemul nativ Medusa de verificare (`AuthVerification`, rutele `/auth/verification/request` și `/auth/verification/confirm`, deja existente în core) — nu s-a construit un sistem custom de coduri stocate în `metadata`. Singura piesă nouă e provider-ul de generare a codului:

- `backend/src/modules/email-code-verification` — provider custom de verificare (`AuthVerificationProvider`), generează cod numeric de 6 cifre în loc de token-ul lung standard, înregistrat sub id-ul `email-code` în modulul `AUTH` din `medusa-config.ts`.
- `backend/src/subscribers/auth-verification-requested.ts` — ascultă evenimentul `auth.verification_requested`, trimite codul pe email.
- Rută nouă `GET /store/customers/me/verification-status` (`backend/src/api/store/customers/me/verification-status/`) — verifică dacă identitatea are un cod confirmat.
- **Grandfathering:** conturile create înainte de această funcționalitate nu au nicio cerere de verificare înregistrată → tratate automat ca „verificate", nu sunt blocate retroactiv. Blocarea se aplică doar identităților pentru care s-a cerut explicit un cod (adică cele înregistrate de acum înainte).
- Storefront: `account/layout.tsx` verifică statusul și afișează un ecran „confirmă emailul" în loc de dashboard dacă nu e verificat; formularul de înregistrare (`modules/account/components/register`) are acum doi pași (formular → cod).

**Notă importantă:** s-a încercat inițial și blocarea directă a login-ului via `projectConfig.http.authVerificationsPerActor` (mecanism nativ Medusa) — a fost eliminată, pentru că bloca *orice* cont fără nicio cerere de verificare înregistrată, inclusiv toți clienții existenți dinainte de acest feature. Gate-ul rămas e doar cel de mai sus (la nivel de pagină `/account`), corect „grandfathered".

### Recuperare parolă

Aproape totul există deja în core Medusa (`POST /auth/customer/emailpass/reset-password` + `.../update`) — singurul lucru nou e trimiterea emailului:

- `backend/src/subscribers/auth-password-reset.ts` — ascultă `auth.password_reset`, construiește link-ul (`STOREFRONT_URL/reset-password?token=...&email=...`) și trimite emailul.
- Storefront: link „Ai uitat parola?" pe pagina de login → ecran de cerere email (`modules/account/components/forgot-password`) → pagină `/reset-password` (`app/[countryCode]/(main)/reset-password/`) cu formular de parolă nouă.

### Verificat

- `npx tsc --noEmit` pe backend și storefront — fără erori noi.
- Backend pornit local (`pnpm dev`) — toate modulele/providerii noi se încarcă fără erori.
- Test end-to-end prin `curl`: `POST /auth/customer/emailpass/register` → `POST /auth/verification/request` → confirmat în loguri că evenimentul `auth.verification_requested` a fost procesat de subscriber, care a încercat trimiterea emailului (a eșuat doar din lipsă de credențiale SMTP completate, eroare prinsă și logată, fără crash). Date de test șterse din DB după verificare.

### Rămas de făcut (amânat explicit)

- **Login cu Google** — pachetul `@medusajs/auth-google` e deja instalat ca dependență indirectă, doar trebuie înregistrat ca provider `AUTH` + credențiale OAuth din Google Cloud Console.
- **Login cu Facebook** — amânat; nu există provider oficial Medusa, ar necesita un provider custom scris de la zero (efort comparabil cu tot ce s-a făcut la acest pas).
- **Rate limiting** — nimic nu limitează momentan cererile de cod de verificare, retrimiterile sau cererile de resetare a parolei. De adăugat înainte ca site-ul să fie public.

## 12. Fix: „Auth identity not found" la ștergerea unui client din Admin

Dintr-o sesiune anterioară exista deja `backend/src/workflows/hooks/customer-deleted.ts` — un **hook** pe `deleteCustomersWorkflow` care ștergea automat `auth_identity`/`provider_identity` la ștergerea unui client din Admin (fix pentru bug-ul „Identity with email already exists" la re-înregistrare cu un email al unui client șters). După ce s-a adăugat codul de verificare la înregistrare (secțiunea 11), ștergerea unui client din Admin a început să dea eroare **„Auth identity not found"**.

### Cauza

Admin-ul apelează `removeCustomerAccountWorkflow` (din core Medusa), care face doi pași, în ordine:
1. Rulează `deleteCustomersWorkflow` ca sub-pas (aici se declanșa hook-ul custom, care ștergea imediat `auth_identity`).
2. Dacă `customer.has_account` e `true`, caută `auth_identity` asociată clientului (după `app_metadata.customer_id`) ca să-i șteargă legătura (`setAuthAppMetadataStep`) — și dacă nu găsește niciuna, aruncă exact eroarea „Auth identity not found".

Hook-ul rula **înainte** de pasul 2 din același flux sincron, deci ștergea `auth_identity`-ul chiar înainte ca pasul 2 să apuce să-l caute — cursă câștigată mereu de hook, deci pasul 2 pica mereu.

### Fix

`backend/src/workflows/hooks/customer-deleted.ts` a fost **șters** și înlocuit cu un **subscriber** nou, `backend/src/subscribers/customer-deleted.ts`, pe evenimentul `customer.deleted`. Diferența esențială: un hook de workflow rulează sincron, în mijlocul fluxului; un subscriber e declanșat abia după ce workflow-ul de nivel superior (`removeCustomerAccountWorkflow`) s-a terminat complet cu succes — deci pasul 2 din core apucă să-și facă treaba (curăță legătura) înainte ca subscriber-ul să șteargă efectiv `auth_identity`/`provider_identity`. Logica de identificare a identității (după email + provider `emailpass`) a rămas neschimbată.

### Verificat

- `npx tsc --noEmit` pe backend — fără erori noi.
- Test end-to-end prin `curl`: înregistrare client de test → creare cont admin (`admin@test.com`) → `DELETE /admin/customers/:id` → răspuns `200 {"deleted":true}`, fără eroare. Confirmat direct în DB (`docker exec medusa-postgres psql ...`) că atât `provider_identity`, cât și `auth_identity` au fost șterse. Date de test curățate din DB după verificare.
