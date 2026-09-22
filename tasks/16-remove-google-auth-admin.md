# 16 — Scoate Google login din Admin panel (păstrează pe storefront)

Status: **DONE ȘI VERIFICAT** (2026-09-07). Vezi `documentatie/08-google-auth.md` („Task 16"),
`ROLLBACK.md` → „Task 16", `securitate/03-backend.md` §5.9.

## Cerință
Elimină opțiunea „Login cu Google" / auth Google **din Admin panel**. Autentificarea
Google pe **storefront** (clienți) rămâne funcțională.

## Ce s-a găsit + rezolvat
- `medusa-config.ts` **nu avea `authMethodsPerActor`** → în Medusa v2, orice provider e
  disponibil oricărui actor. `GET /auth/user/google` întorcea 200 + URL consimțământ →
  login de admin prin Google, fără parolă (problemă de securitate, nu doar UI).
- Fix (1 fișier, `backend/medusa-config.ts` → `projectConfig.http`):
  ```ts
  authMethodsPerActor: {
    user: ["emailpass"],
    customer: ["emailpass", "google"],
  }
  ```
- Verificat live: `/auth/user/google` → `400 not_allowed`; `/auth/customer/google` → `200`.
- Nu exista buton custom de Google în `src/admin/` — dashboard-ul îl afișa nativ pentru că
  providerul era înregistrat global. Cu restricția de mai sus, dashboard-ul nu-l mai arată.
- Rutele `src/api/admin/customers/[id]/{set-password,send-reset-password,change-email}`
  (task 10) rămân — gestionează clienți Google, n-au legătură cu login-ul de admin.

---
## (istoric) Context și întrebări de dinainte de implementare

## Context existent
- Task 10 (DONE, verificat live): `@medusajs/medusa/auth-google` + account linking +
  fix rute admin. Vezi `tasks/10-google-auth.md`, `documentatie.md`, `ROLLBACK.md`,
  `SECURITATE.md §5.9`.
- Providerul `google` a fost adăugat probabil în `authMethodsPerActor` atât pentru
  `customer` cât și pentru `user` (admin), plus un buton pe login-ul de admin.

## De clarificat înainte de plan
- Se scoate doar butonul din UI-ul de admin, sau și providerul `google` din
  `authMethodsPerActor.user` (blocare la nivel de API)? Recomandare: **ambele**.
- Există deja utilizatori admin care s-au logat cu Google și trebuie să-și seteze parolă
  înainte de a pierde accesul?
- Rămâne codul de „fix rute admin" din task 10 (dacă e independent de auth)?

## Zone probabile de atins
- `backend/medusa-config.ts` — `@medusajs/auth` `providers` / `authMethodsPerActor`
- `backend/src/admin/*` — orice widget/override pe login-ul de admin adăugat la task 10
- `backend/src/api/*` — rute custom de callback/linking dacă erau scoped pe admin
- `SECURITATE.md §5.9` — actualizare (Google rămâne doar pe customer)
- `documentatie.md` + `ROLLBACK.md` — notă de modificare
