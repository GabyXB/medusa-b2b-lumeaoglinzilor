# 31 — Poartă PIN pre-lansare storefront

Status: **DONE (2026-09-12)** — activată live pe domeniul real
(`SITE_ACCESS_ENABLED=true` în `storefront/.env.local`, PIN neschimbat). Cerință
directă owner (sesiunea de securitate/domeniu, nu vine din `ramas.md`).

## Scop
Când storefront-ul ajunge pe domeniul real, înainte de lansarea oficială, orice
vizitator trebuie să introducă un cod PIN pentru a vedea site-ul — să nu fie public
(indexabil, vizibil clienților) înainte de a fi gata.

## Implementare
- Gate în `storefront/src/middleware.ts`: dacă `SITE_ACCESS_ENABLED=true` și lipsește
  cookie-ul valid, orice cerere (în afară de `/site-access` și `/api/*`) e redirectată
  la `/site-access`.
- `storefront/src/app/site-access/page.tsx` + `modules/common/components/site-access-form`
  — formular cu un singur câmp (cod), `robots: noindex`.
- `storefront/src/app/api/site-access/route.ts` — verifică PIN-ul din `SITE_ACCESS_PIN`,
  setează cookie `site_access` (httpOnly, 30 zile) cu hash-ul PIN-ului (SHA-256), nu
  valoarea în clar.
- `storefront/.env.local`: `SITE_ACCESS_ENABLED=false` (dezactivat local, nu deranjează
  dev-ul), `SITE_ACCESS_PIN=29102006`.
- Detalii + rollback: `ROLLBACK.md` „Rollback: Poartă PIN pre-lansare storefront (Task 31)".

## De făcut la lansarea pe domeniu
1. În `.env`-ul de producție: `SITE_ACCESS_ENABLED=true` (+ `SITE_ACCESS_PIN` — poate
   rămâne același sau schimbat).
2. La lansarea oficială (site public): `SITE_ACCESS_ENABLED=false` sau șterge ambele
   variabile.

## Notă de securitate
E o poartă de tip „coming soon", nu un mecanism de autentificare — cookie-ul e
verificabil (hash SHA-256 al PIN-ului), dar oricine cunoaște PIN-ul intră; nu ține loc
de autentificare reală. Suficient pentru a ține motoarele de căutare și vizitatorii
întâmplători departe înainte de lansare.

## Legătură
Independent de `planificare_2.md`, dar relevant pentru Blocul C (owner ops) — de
verificat live imediat ce domeniul e conectat prin `cloudflared` (C.1).
