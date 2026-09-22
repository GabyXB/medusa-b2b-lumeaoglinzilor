# 03 — Traducere flux Oferte (pop-up „Ofertă" + zona /account/quotes)

Status: IMPLEMENTAT (2026-08-27) — de verificat live

## Clarificare (de la user)
Funcționalitatea ofertelor e OK (merge, se vede în profil). Nu mai e nevoie de
buton nou spre coș — **doar traducere**. Scope real: cele 2 pop-up-uri + toată
zona `/account/quotes` erau hardcodate în engleză.

## Ce s-a făcut
- Namespace `Quotes` nou în `messages/{en,ro}/cart-checkout.json` (pop-up-uri) +
  `messages/{en,ro}/account.json` (zona profil), unite prin `deepMerge`.
- `useTranslations("Quotes")` / `getTranslations` în: `request-quote-prompt`,
  `request-quote-confirmation`, `quotes/page.tsx`, `quotes-overview`,
  `quote-details`, `quote-messages`, `quote-table`, `quote-status-badge`.
- Fără modificări de logică/design.
- `tsc --noEmit` trece; JSON-urile valide.
- Rollback: `ROLLBACK.md` + `rollback/traducere-oferte/`.

## De verificat live (RO și EN)
- [ ] Buton „Ofertă" din nav, nelogat / coș gol → pop-up tradus (pași + footer).
- [ ] Buton „Ofertă" logat cu produse → pop-up „Trimite solicitarea…" tradus, Anulează/Trimite.
- [ ] `/account/quotes` gol → „Nimic de văzut aici" etc.
- [ ] Pagina unei oferte: Înapoi, statusuri badge, Total curent/nou, Acceptă/Respinge
      + modalele, secțiunile Client/Companie, Mesaje, badge-urile Nou/Eliminat/Modificat.

---
_(cerință originală mai jos)_

## Cerință
Butonul „Ofertă" să deschidă un pop-up (modal), tradus RO/EN, care conține un
buton ce duce produsul în coș.

## De clarificat înainte de plan
- Unde apare butonul „Ofertă" acum (PDP, listare, widget quote existent)?
- Pop-up-ul e legat de modulul `quote` existent sau e pur „adaugă în coș"?
- Ce conținut are pop-up-ul în afară de buton (preț, cantitate, mesaj)?
- Sistemul de i18n folosit pe storefront (next-intl / dicționar propriu)?

## Zone probabile de atins
- `storefront/src/modules/quotes/*` sau componenta butonului de ofertă
- component modal nou + fișiere de traduceri
- acțiune „add to cart" din `storefront/src/lib/data/cart.ts`
