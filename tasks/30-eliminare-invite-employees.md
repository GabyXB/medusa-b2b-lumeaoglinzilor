# 30 — Eliminare secțiune „Invite Employees" din storefront

Status: **DONE (2026-09-12)**. Desprins din `ramas.md` (sesiunea 2026-09-10), item 4.
Decizie owner (2026-09-11): se elimină din storefront acum; planul de **implementare**
a invitațiilor (task 24 Partea B) se mută în `posibil_todo/` pentru mai târziu, nu se
șterge.

## Scop
Scoaterea secțiunii „Invite Employees" din storefront (zona de cont companie) —
componenta `storefront/src/modules/account/components/invite-employee-card/index.tsx`.
Momentan butonul doar afișează `toast.info(t("notImplemented"))` — nu există logică
backend de eliminat.

## Decizie luată (rezolvă conflictul din `ramas.md` item 4)
`tasks/24-functii-cont-neimplementate.md` Partea B conținea un plan complet cercetat
(2026-09-10) de a **implementa** „Invită angajat" (model `company_invitation`, ~14 fișiere
backend + ~7 storefront, flux token + pagină de acceptare). Owner-ul a decis opusul pentru
acum: se elimină UI-ul, planul rămâne disponibil ca opțiune viitoare.

## Pași de execuție (la deschiderea acestui task)
1. **Mutare plan**: creare `posibil_todo/invite-employee-b2b.md` cu conținutul integral al
   secțiunii „Plan Partea B — Invită angajat" din `tasks/24-functii-cont-neimplementate.md`
   (liniile 41–143 la data acestei notițe), + antet cu data mutării și motivul.
2. **Actualizare task 24**: secțiunea Partea B înlocuită cu un pointer scurt către
   `posibil_todo/invite-employee-b2b.md` + status „MUTAT, nu se implementează acum";
   scoatere referințe „Invite Employees" din „Butoane / locuri afectate" și „De implementat".
3. **Eliminare cod**:
   - Ștergere `storefront/src/modules/account/components/invite-employee-card/` (folder întreg).
   - `storefront/src/app/[countryCode]/(main)/account/@dashboard/company/page.tsx` — scos
     import-ul `InviteEmployeeCard` + blocul JSX „Invite Employees" (heading + card).
   - `storefront/messages/{ro,en}/account.json` — scoase cheile folosite doar de acest card
     din namespace-ul `Employees`: `name`, `firstNameShort`, `lastNameShort`, `emailLabel`,
     `enterEmail`, `sendInvite` (verificat: nefolosite în `employees-card` sau altundeva).
4. **Rollback obligatoriu** (repo fără git): `rollback/task-30-remove-invite-employee/`
   cu backup pentru cele 3 fișiere editate/șterse, înainte de orice modificare + secțiune
   nouă în `ROLLBACK.md`.
5. **Verificare**: `tsc` + boot-check + vizual în `/account/company` (secțiunea nu mai
   apare, restul paginii — Company/Approval Settings/Employees — neafectat).
6. Update `tasks/README.md` (rând 24 — notă „Invite Employees eliminat din UI, plan mutat";
   rând nou 30).

## Fișiere atinse
- `storefront/src/modules/account/components/invite-employee-card/**` (șters)
- `storefront/src/app/[countryCode]/(main)/account/@dashboard/company/page.tsx`
- `storefront/messages/{ro,en}/account.json`
- `tasks/24-functii-cont-neimplementate.md`
- `posibil_todo/invite-employee-b2b.md` (nou)

## Legătură
Task 24 (sursa planului mutat), `ramas.md` item 4.
