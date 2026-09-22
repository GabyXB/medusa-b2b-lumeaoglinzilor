# 11 — Footer links publice + pagină Contact

Status: IMPLEMENTAT (2026-09-08), de verificat live.

## Cerință
- Link-uri publice de afișat prin link (footer și/sau pagina de contact): Facebook,
  adresă fizică, eventual telefon / email / program.
- Creare pagină `/contact` cu structură + conținut propuse de noi, apoi confirmate.

## Decizii luate
- Modul backend nou `contactInfo` (o singură înregistrare, `handle: "default"`) — editabil
  din Admin, la fel ca modulul `legalPage` (task 05): facebook_url, instagram_url, address,
  google_maps_url (link Maps gata făcut, nu geocodare automată), phone, email, hours_ro/en,
  intro_ro/en, is_published.
- Footer: sub Facebook → Instagram → Maps (iconițe SVG inline, fără librărie nouă), fiecare
  cu link către pagina reală / Google Maps; plus telefon, email, program.
- Pagină `/contact` — statică, conținut din același modul (editabil din Admin), bilingv RO/EN
  (`next-intl`), cu card date companie + social + legături Termeni/GDPR.

## Ce s-a atins
- Backend: `src/modules/contact-info/**` (model, service, migrația
  `Migration20260908150000.ts`), `src/workflows/contact-info/**` (`upsertContactInfoWorkflow`),
  `src/api/admin/contact-info/**` (route + validators + middlewares), `src/api/store/contact-info/route.ts`,
  `src/admin/routes/contact-info/page.tsx` (pagină Admin „Date de contact"),
  `medusa-config.ts` (înregistrare modul), `src/api/admin/middlewares.ts`.
- Storefront: `src/lib/data/contact.ts`, `src/modules/common/icons/social.tsx` (Facebook/Instagram/MapPin),
  `src/modules/contact/templates/contact-template.tsx`,
  `src/app/[countryCode]/(main)/contact/page.tsx`, `messages/{en,ro}/contact.json`,
  `src/i18n/request.ts` (merge namespace `Contact` + chei `Footer.contact/address/hours`),
  `src/modules/layout/templates/footer/index.tsx` (coloană nouă cu social/adresă/telefon/email/program
  + link „Contact"; grid `md:grid-cols-3` → `md:grid-cols-4`).

## Pași manuali după merge
1. `cd backend && pnpm medusa db:migrate` — creează tabela `contact_details`.
2. Restart backend + storefront.
3. Admin › „Date de contact” — completează Facebook, Instagram, adresă, link Google Maps,
   telefon, email, program (RO/EN), text introductiv `/contact` (RO/EN), apoi „Publicat” = ON
   (altfel `/contact` dă 404 și footer-ul nu afișează blocul de contact).

## TODO — polish vizual

Pagina `/contact` folosea stil neutru Medusa (`text-ui-fg-*`), nealiniat la
redesign-ul „Vitrina" (`lamp-*`/`street-*` tokens, Marcellus) aplicat pe restul
storefront-ului — vezi memoria `redesign_storefront_vitrina`. Footer-ul era deja
aliniat (scris direct cu tokenii `street-*`/`plate-label` la task 11).

- **Pas 1 (FĂCUT, 2026-09-08):** re-stilizare manuală a
  `contact-template.tsx` cu tokenii deja existenți — `lamp-panel` pentru cardul
  de date, `plate-label` pentru etichete, `font-display`/`text-lamp-ink` pentru
  titlu, `text-brass`/`hover:text-brass-deep` pe linkuri/iconițe,
  componenta comună `OrnamentDivider` sub intro. Fără a re-derive lumea vizuală.
  `tsc --noEmit` curat după modificare.
- **Pas 2 (opțional, mai ambițios — de rulat separat, la cerere):**
  `/impeccable:impeccable` pe `/contact`, cu mențiunea explicită să **continue**
  direcția „Vitrina" existentă (NU „shape" de la zero — ar risca o lume vizuală
  nouă, incoerentă cu restul site-ului).

Același TODO (ambele pași, încă neatins) se aplică și paginilor legale
(`/terms-of-sale`, `/privacy-policy`), task 05/18.
