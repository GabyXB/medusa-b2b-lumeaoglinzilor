# 29 — Ștergere cont self-service (GDPR art. 17)

Status: **DONE (2026-09-12)**, verificat live end-to-end. Desprins din `ramas.md`
(sesiunea 2026-09-10), item 9. Decizii owner: ștergere **imediată** (fără fereastră
de grație); comenzi păstrate anonimizate, **fără termen de retenție fix** (rămâne
task 18); **dacă userul șters era admin de firmă, se șterge și compania**.
Detalii complete + fișiere + verificare live: `rollback/29-stergere-cont-gdpr.md`.

## Scop
Buton în pagina de cont → clientul își cere ștergerea contului.

## Context — GDPR art. 17 („dreptul la ștergere")
- Flux: confirmare (parolă / email) → workflow backend care **anonimizează** datele
  personale (nume, email, telefon, adrese) și **păstrează** comenzile în formă anonimizată
  (obligație legală de păstrare a documentelor contabile — vezi `securitate/11` retenție).
- De decis: ștergere imediată vs. „soft delete" + fereastră de grație + job.
- Trebuie să șteargă și `provider_identity` + `auth_identity` (ca la offboarding admin —
  `planificare_2.md` C.11), altfel tokenul rămâne valid.
- Email de confirmare a ștergerii.

## De implementat
- Zona „Contul meu": `storefront/src/modules/account/components/**` (vezi
  `security-card/index.tsx` — acolo stă deja „Schimbă parola" din task 24 Partea A, model de
  card de securitate cont).
- Backend: workflow nou + rută `POST /store/customers/me/delete` (auth sesiune) +
  `Modules.AUTH` pentru ștergere `provider_identity` + `auth_identity`.

## De decis înainte de implementare
- Ștergere imediată vs. soft-delete cu fereastră de grație.
- Politica de retenție facturi/comenzi anonimizate (owner + `securitate/11`).

## Legătură
`securitate/01` §2, `securitate/11` (retenție); `planificare_2.md` B + C.11 (aceeași capcană
cu `auth_identity` ca la offboarding admin); task 24 (funcții cont); task 18 (retenție
facturi).
