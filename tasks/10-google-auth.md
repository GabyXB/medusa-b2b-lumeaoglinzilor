# 10 — Login cu Google

Status: **IMPLEMENTAT ȘI FUNCȚIONAL** (verificat live, 2026-08-28).
Vezi `ROLLBACK.md` „task 10", `documentatie.md` §20, `SECURITATE.md` §5.9.

## Cerință
„Login with Google" în Medusa v2 + storefront. Login cu Google trebuie să ducă în același
cont ca email/parolă când e același email. Funcțiile admin (set/reset parolă) să meargă și
pentru conturile Google.

## Decizie
După o primă tentativă cu `@nualt/medusa-plugin-better-auth` (revert complet), s-a ales
provider-ul **oficial** `@medusajs/medusa/auth-google` — minim, fără dependență nouă, fără
tabele noi, rollback trivial. Doar Google, doar clienți.

## Livrat
- **Backend:** provider `google` în `Modules.AUTH` (gate pe `GOOGLE_CLIENT_ID/SECRET`);
  rută custom `POST /store/customers/google-link` (link la client existent pe email verificat
  de Google, sau creare cont nou); `src/lib/ensure-emailpass-identity.ts`; fix pe rutele admin
  `set-password` / `send-reset-password` / `change-email` ca să meargă pentru conturi Google.
- **Storefront:** `src/lib/auth/google.ts`, pagină `/[cc]/auth/google/callback`,
  `<GoogleLogin />` în login + register (gate pe `NEXT_PUBLIC_GOOGLE_LOGIN_ENABLED`),
  `setGoogleSession` server action, chei i18n RO/EN.
- Cont Google = persoană fizică.

## Verificat live
- Login Google email nou → cont creat, logat.
- Login Google pe email cu cont-parolă → același cont.
- Admin set/reset parolă pe client Google → funcționează.
- emailpass + email-code-verification neatinse.

## Rămas (opțional / producție)
- `GOOGLE_CALLBACK_URL` pe domeniul real; storefront + API same-site; rate-limit `/auth/*`.
- Regenerează `GOOGLE_CLIENT_SECRET` (a apărut în istoricul unei sesiuni Claude Code).
- Pas „completează firma" post-login pentru conturi B2B; alte provider-e OAuth.
