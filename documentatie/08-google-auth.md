> Parte din documentația proiectului. Index complet: `documentatie/README.md`.
> Arhiva monolitică originală: `old_documentatie.md`.

## 20. Login cu Google (task 10)

### Ce face
Adaugă provider-ul oficial `@medusajs/medusa/auth-google` în `Modules.AUTH`, lângă
`emailpass`. Buton „Continuă cu Google" pe paginile de login și register din storefront.
`emailpass` + `email-code-verification` rămân neatinse — Google e un provider separat
(`id: "google"`), nu partajează identitățile `emailpass`.

**Fără dependență nouă** — `@medusajs/auth-google@2.17.2` vine deja împreună cu
`@medusajs/medusa`.

### Activare
- **Backend:** `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET` în `backend/.env`. Fără ele,
  provider-ul nu se înregistrează și autentificarea rămâne pe email/parolă.
  `GOOGLE_CALLBACK_URL` = pagina de callback din storefront (în dev cu prefix de țară:
  `http://localhost:8000/ro/auth/google/callback`). `AUTH_CORS` include originea storefront.
- **Storefront:** `NEXT_PUBLIC_GOOGLE_LOGIN_ENABLED=true` în `.env.local` (afișează butonul).

### Google Cloud Console (pas manual)
Creează un **OAuth Client (Web)**. La „Authorized redirect URIs" pune **exact** valoarea
din `GOOGLE_CALLBACK_URL`. Scopurile cerute de Medusa: `email profile openid`.

### Fluxul
1. Buton „Continuă cu Google" → `sdk.auth.login("customer", "google", {})` → `{ location }`
   (URL consimțământ Google) → `window.location.href = location`.
2. Google → redirect la `GOOGLE_CALLBACK_URL` cu `?code=...&state=...`.
3. Pagina `/[cc]/auth/google/callback` (client) → `sdk.auth.callback("customer","google",{...})`
   → token. La **prima logare** (`actor_id` gol în token): `POST /store/customers/google-link`
   (rută custom, vezi mai jos) apoi `POST /auth/token/refresh`.
4. `setGoogleSession(token)` (server action) → cookie `_medusa_jwt` + `completeLogin` +
   `transferCart` (aceiași pași ca login-ul cu parolă).

Callback-ul rulează în browser (SDK-ul face apelurile), apoi predă token-ul unei server
action pentru cookie-ul httpOnly.

### Linking cont: `POST /store/customers/google-link` (rută custom)
`src/api/store/customers/google-link/route.ts` — autentificată cu token-ul Google
(`authenticate("customer", ["bearer"], { allowUnregistered: true })`). La prima logare:
- citește email + nume din `user_metadata` al `provider_identity` Google;
- dacă **există deja un client cu acel email** (cont activ) → setează
  `auth_identity.app_metadata.customer_id` la clientul existent → **login cu Google duce în
  același cont** ca email/parolă. Match pe email e sigur: `auth-google` respinge login-ul dacă
  Google raportează `email_verified: false`.
- altfel → creează cont nou (`createCustomerAccountWorkflow`, legat de acest `auth_identity`).
- în ambele cazuri → `ensureEmailpassIdentity` (vezi mai jos).

### `ensureEmailpassIdentity` + rutele admin
`src/lib/ensure-emailpass-identity.ts` — creează o `provider_identity` `emailpass` **fără
parolă** (`entity_id` = email), atașată la `auth_identity`-ul clientului, dacă nu există deja.

Un client creat prin Google are doar o identitate `google`, deci rutele admin
`set-password` / `send-reset-password` și resetarea parolei din storefront n-ar avea pe ce
acționa. Fix:
- `google-link` cheamă `ensureEmailpassIdentity` la link/creare;
- `admin/customers/[id]/set-password` — dacă lipsește identitatea `emailpass`, o creează (în
  loc de 400);
- `admin/customers/[id]/send-reset-password` — `ensureEmailpassIdentity` înainte de generarea
  token-ului;
- `admin/customers/[id]/change-email` — sincronizează și `user_metadata.email` al identității
  Google.

Rezultat: un client cu login-Google poate avea și o identitate `emailpass` fără parolă pe
același `auth_identity`; adminul îi poate seta/reseta parola, iar apoi poate loga și cu
email/parolă în **același cont**.

### B2B și verificare
- Cont Google = persoană fizică (fără `company`/`employee`), ca fluxul `individual`.
- `GET /store/customers/me/verification-status` → `{"verified": true}` (email verificat de
  Google, nu există înregistrare `email-code`).

### Verificat (funcțional, live)
- `npx tsc --noEmit` — backend cele 2 erori preexistente, storefront curat.
- `GET /auth/customer/google` → `{"location":"https://accounts.google.com/o/oauth2/v2/auth?...redirect_uri=<GOOGLE_CALLBACK_URL>...scope=email+profile+openid..."}`.
- Login Google, email nou → cont creat, logat.
- Login Google pe email cu cont-parolă existent → același cont (linked).
- Admin `set-password` / `send-reset-password` pe client Google → funcționează.
- Fără `GOOGLE_CLIENT_*` → `/auth/customer/google` 401 fără crash; `emailpass` funcțional.

### TODO / opțional
- Producție: `GOOGLE_CALLBACK_URL` pe domeniul real, storefront + API same-site, rate-limit
  `/auth/*` la reverse proxy, `NEXT_PUBLIC_GOOGLE_LOGIN_ENABLED=true` doar după config backend.
- Regenerează `GOOGLE_CLIENT_SECRET` (a apărut în istoricul unei sesiuni).
- Pas „completează firma" post-login pentru conturi B2B; alte provider-e OAuth.

### Task 16 (2026-09-07) — Google restricționat la clienți; scos din Admin

**Problemă:** `medusa-config.ts` nu avea `authMethodsPerActor`. În Medusa v2, fără el, **orice
provider e disponibil pentru orice actor** — deci `GET /auth/user/google` era activ (200 + URL
consimțământ) și pagina de login din dashboard afișa buton „Continuă cu Google". Un cont Google
cu email = emailul unui admin ar fi dat sesiune de admin **fără parolă**.

**Fix (`backend/medusa-config.ts`, `projectConfig.http`):**
```ts
authMethodsPerActor: {
  user: ["emailpass"],
  customer: ["emailpass", "google"],
},
```

**Verificat live:** `GET /auth/user/google` → `400 {"type":"not_allowed","message":"The actor
type user is not allowed to use the auth provider google"}`; `GET /auth/customer/google` →
`200` (neschimbat). `npx tsc --noEmit` backend curat. Rutele admin de gestionare a clienților
Google (`set-password` / `send-reset-password` / `change-email`) rămân — n-au legătură cu
login-ul de admin. Rollback: `ROLLBACK.md` → „Task 16".
