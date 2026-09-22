# 21 — Optimistic UI + verificare SSR în producție

Status: **COMPLET (2026-09-10)**. Partea 1 implementată, Partea 2 verificată (doc §29).
Punctele „rămas" de mai jos sunt opționale — dacă se abordează, devin task-uri noi.

Status detaliat:
- **Partea 1 (Optimistic UI)** — DONE. Vezi `documentatie/17-ssr-optimistic-ui.md` §29.1
  și `ROLLBACK.md` (intrarea „task 21, Partea 1"). Add-to-cart / qty ± / remove aveau
  deja `useOptimistic` în `cart-context.tsx`; codul de promoție a fost adăugat pe
  același tipar. Wishlist/favorite **exclus** (decizie owner 2026-09-10) — nu există
  în cod, ar cere modul backend + link → task separat.
- **Partea 2 (SSR)** — VERIFICAT (doc, fără cod). Vezi `documentatie/17-ssr-optimistic-ui.md` §29.2.

## Rezultat verificare SSR (pe scurt)

- Conceput corect: `pnpm build` → `next build` (compilare unică), `pnpm start` →
  `next start` (randare pe server din bundle compilat). Vizitatorul **nu** compilează.
- `next.config.js` fără `output: standalone/export` → server Node standard de producție.
- Toate rutele de magazin ies `ƒ (Dynamic)` fiindcă `(main)/layout.tsx` citește
  `cookies()` (`retrieveCustomer` + `retrieveCartForRegion`). Corect pentru B2B
  (preț per companie, coș per sesiune). Datele publice (`regions`, `collections`,
  `categories`, `campaigns`) rămân cache-uite partajat.
- **Problema reală**: scripturile locale (`hard-restart.ps1`, `soft-restart.ps1`,
  `docker-compose.yml`) pornesc `pnpm dev` (`next dev`) → azi storefront-ul rulează
  în dev mode (compilare la prima vizită per rută). Pornire compilată, manual:
  `cd storefront && pnpm build && pnpm start`.

## Rămas (opțional, roadmap separat dacă se dorește)

- Optimistic UI pentru: adrese cont, flux Oferte, note line item.
- `generateStaticParams` + ISR pe `products/[handle]` / `collections/[handle]`
  (necesită izolarea layout-ului public de `cookies()`).
- `prod-restart.ps1` (dacă owner-ul se răzgândește re: script).
- Wishlist — task nou.
