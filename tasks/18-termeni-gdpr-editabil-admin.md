# 18 — Update Termeni & Condiții + GDPR editabile din Admin

Status: TODO (needeschis) — extinde task 05.

## Cerință
- Textul Termeni & Condiții + GDPR să stea într-un fișier `.md` (sursă versionabilă).
- Să poată fi actualizat din Admin panel.
- Căutare în documentație cum trebuie redactat textul (structură legală corectă pentru
  e-commerce RO: ANPC, drept de retragere 14 zile, SOL/ODR, date operator, DPO etc.).

## Context existent (task 05 — DONE)
- Modul backend `legal-page` există: câmpuri `*_ro` / `*_en`, editabil din
  Admin › Pagini legale, randat cu `react-markdown`, seed în `seed-legal-pages.ts`.
- Rutele storefront `/terms-of-sale` + `/privacy-policy` există.

## Ce mai e de făcut aici
- Sursă `.md` în repo (ex: `docs/legal/termeni.ro.md`, `gdpr.ro.md`, + `.en`) care
  alimentează seed-ul — momentan textul e placeholder inline în script.
- Script de import: `pnpm medusa exec ./src/scripts/import-legal-pages.ts` citește `.md`-urile
  și face upsert (fără să suprascrie dacă adminul a editat manual — flag `--force`).
- Conținut real redactat pe structura legală (de completat de jurist; noi punem schelet + secțiuni).
- Verificare că editorul din Admin suportă textul lung (markdown, fără tabele — `remark-gfm` neinstalat).

## De clarificat
- Rămân doar 2 pagini (Termeni, GDPR) sau se adaugă și „Politică retur / ANPC", „Cookies", „Livrare"?
- Editor Admin: textarea markdown simplu (actual) e ok, sau vrei un rich-text?

## Zone probabile de atins
- `docs/legal/*.md` (nou)
- `backend/src/scripts/import-legal-pages.ts` (nou) / modificare `seed-legal-pages.ts`
- `backend/src/admin/routes/legal-pages/page.tsx` (dacă schimbăm editorul)
- `documentatie.md` §16 + `ROLLBACK.md`
