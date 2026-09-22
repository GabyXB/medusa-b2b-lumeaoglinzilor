# 24 — Funcții din „Contul meu" încă neimplementate (butoane „Neimplementat")

Status: Partea A DONE, Partea B MUTATĂ (nu se implementează acum). Desprins din task 22
(curățenie UI storefront).
- Partea A (schimbare parolă) — IMPLEMENTAT 2026-09-10 (varianta „link de resetare").
- Partea B (invită angajat) — **MUTATĂ, nu se implementează acum** (decizie owner
  2026-09-11, executată la task 30, 2026-09-12): secțiunea „Invite Employees" a fost
  eliminată din storefront (era oricum doar `toast.info`, fără logică reală). Planul
  complet cercetat 2026-09-10 rămâne disponibil ca opțiune viitoare în
  `posibil_todo/invite-employee-b2b.md`. Vezi `tasks/30-eliminare-invite-employees.md`
  + `rollback/task-30-remove-invite-employee/` pentru detalii ale eliminării.

## Decizii (2026-09-10)
- Ordine: A întâi (mic, izolat), livrat separat; apoi B.
- A: **iniţial** s-a încercat formular in-place (parola curentă → nouă →
  confirmare) cu verificare prin re-login + `sdk.auth.updateProvider`. NU
  funcţionează: Medusa 2.19 a înăsprit `POST /auth/customer/emailpass/update`
  (`backend/.medusa/.../api/auth/utils/validate-token.js` cere
  `token.purpose === "reset"` + `jti` → single-use token din fluxul de reset;
  token-ul de sesiune e respins cu 401 „Invalid token").
- A (final, pentru acum): butonul „Schimbă parola" declanşează fluxul existent
  de resetare pe email (`sdk.auth.resetPassword`) → email cu link →
  pagina `/reset-password`. Fără backend nou.
- B: roluri doar admin/membru (se refolosește `employee.is_admin`, fără schimbări de schemă).
- Rate-limiting de bază INCLUS în acest task (interimar; task 07 îl înlocuiește
  cu store partajat).

## Implementare Partea A (2026-09-10)
- `storefront/src/lib/data/customer.ts` — acţiune nouă `sendMyPasswordResetLink`
  (citeşte clientul logat, apelează `sdk.auth.resetPassword` pentru emailul lui).
- `storefront/src/modules/account/components/security-card/index.tsx` — butonul
  „Schimbă parola" trimite linkul + toast de confirmare (în loc de toast
  „Neimplementat").
- `storefront/messages/{ro,en}/account.json` — chei `Security.*`
  (`changePassword`, `resetHint`, `resetLinkSent`); ştearsă `Security.notImplemented`.
- Rollback: `rollback/task-24-password-change/` + `ROLLBACK.md`.

## TODO pentru Partea A „completă" (opţional, dacă se vrea UX in-place)
- Necesită rută custom `POST /store/customers/me/password` (auth sesiune):
  verifică parola curentă cu `authModule.authenticate("emailpass", { body })`,
  apoi `authModule.updateProvider("emailpass", { entity_id: email, password })`
  la nivel de modul (ocoleşte garda HTTP). Mitigări obligatorii (task 07):
  rate-limit per client + per IP, email de notificare „parola ta a fost
  schimbată", log de audit. Marginal mai slab decât resetul pe email
  (fereastra „token de sesiune furat + parola cunoscută").

## Plan Partea B — Invită angajat — MUTAT

Planul complet (cercetat 2026-09-10) a fost mutat în întregime în
`posibil_todo/invite-employee-b2b.md` — acela e sursa de adevăr acum, nu duplica
conținutul aici. Componenta `invite-employee-card` a fost ștearsă din storefront la
task 30 (2026-09-12).

## Context
În storefront există butoane vizibile clienților B2B logați care, la click, afișează
doar un toast `toast.info(t("notImplemented"))` → „Neimplementat". Funcționalitatea
din spate lipsește. Task 22 a decis: nu le ascundem, ci le implementăm aici.

## Butoane / locuri afectate
- `storefront/src/modules/account/components/security-card/index.tsx`
  — „Schimbă parola" — REZOLVAT (Partea A).

## De implementat
### A. Schimbare parolă (client) — DONE
- Flux: „trimite link de resetare pe email" (`sdk.auth.resetPassword`).
- Refolosește componentele din `reset-password-form`.

### B. Invită angajat (companie B2B) — MUTAT
Vezi `posibil_todo/invite-employee-b2b.md`.

## Zone probabile de atins
- `storefront/src/modules/account/components/security-card/**`
- `storefront/src/lib/data/customer.ts`

## Note
- Partea A e livrată; Partea B mutată în `posibil_todo/` (task 30).
