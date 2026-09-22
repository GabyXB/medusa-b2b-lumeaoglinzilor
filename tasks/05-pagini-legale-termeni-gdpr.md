# 05 — Pagini Termeni & Condiții + GDPR

Status: DONE (2026-08-27) — vezi `documentatie.md` §16 și `ROLLBACK.md` „Pagini legale (Termeni & GDPR) — task 05".

## Cerință
Generare pagină „Termeni și Condiții" + pagină „GDPR", păstrând designul standard
oferit de MedusaJS (storefront).

## Decizii luate
- Conținut: **draft RO + EN generat** (placeholder în `seed-legal-pages.ts`), de completat de jurist.
- **Editabil din Admin** — modul backend nou `legalPage` (nu hardcodat).
- **Bilingv RO/EN** — câmpuri `*_ro` / `*_en`, limba aleasă din cookie-ul `NEXT_LOCALE`.
- **Link în footer** + **checkbox „accept termeni" la checkout** (client-side; server-side → task 04).
- Rute: se refolosesc `/terms-of-sale` + `/privacy-policy` (erau deja linkuri moarte în checkout).
- Markdown randat cu `react-markdown` (deja în deps). Fără tabele (nu e instalat `remark-gfm`).

## Ce s-a atins
- Backend: `src/modules/legal-page/`, `src/workflows/legal-page/`, `src/api/{admin,store}/legal-pages/`,
  `src/admin/routes/legal-pages/page.tsx`, `src/scripts/seed-legal-pages.ts`, `medusa-config.ts`,
  `src/api/admin/middlewares.ts`.
- Storefront: `src/lib/data/legal.ts`, `src/modules/legal/templates/`, rutele `terms-of-sale` +
  `privacy-policy`, `messages/{en,ro}/legal.json`, `src/i18n/request.ts`, footer, `checkout/.../review`.

## Pași manuali după merge
1. `cd backend && pnpm medusa migrations show` (verificare) apoi `pnpm medusa db:migrate`.
2. `pnpm medusa exec ./src/scripts/seed-legal-pages.ts` — **o singură dată** (re-rularea suprascrie textul).
3. Restart backend + storefront.
4. Editează textul real din Admin › Pagini legale.
