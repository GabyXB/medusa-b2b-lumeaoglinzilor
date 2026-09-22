# §25 — Footer social/contact + pagină /contact (task 11)

Data: 2026-09-08. Task: `tasks/11-footer-contact-public.md`.

## 25.1 Ce s-a cerut

- Footer: logo Facebook + numele paginii (link), sub el Instagram (link), sub el
  logo Maps + adresa (link către Google Maps la click).
- Program de lucru, email, telefon.
- Pagină `/contact` cu toate aceste date, statică, editabilă din Admin.

## 25.2 Decizie de arhitectură: un singur modul, două locuri de afișare

În loc de date hardcodate în footer + text separat pe pagina `/contact` (două
locuri de editat, ușor de dezsincronizat), s-a creat un modul backend nou
`contactInfo`, cu o singură înregistrare (`handle: "default"`), pe același
tipar ca `legalPage` (task 05, §16): model + service + `MedusaService`, workflow
de upsert cu compensare, rute `admin`/`store`, pagină Admin de editare. Atât
footer-ul cât și `/contact` citesc aceleași date prin `getContactInfo()`
(`storefront/src/lib/data/contact.ts`), fetch către `/store/contact-info`.

Câmpuri: `facebook_url`, `instagram_url`, `address`, `google_maps_url` (link Maps
gata generat, lipit de admin — nu se face geocodare automată din adresă),
`phone`, `email`, `hours_ro`/`hours_en`, `intro_ro`/`intro_en` (text scurt pentru
hero-ul paginii `/contact`), `is_published`.

`GET /admin/contact-info` creează automat rândul implicit la prima citire (dacă
nu există încă) — evită un ecran gol/404 în Admin înainte de primul restart +
migrare.

## 25.3 Iconițe fără dependință nouă

Nu exista nicio librărie de iconițe generice (Facebook/Instagram/pin hartă) în
storefront — `@medusajs/icons` are doar `MapPin` (folosit în Admin), nu are
Facebook/Instagram. S-au scris 3 SVG-uri inline minimale în
`storefront/src/modules/common/icons/social.tsx`, refolosite atât în footer cât
și în template-ul paginii `/contact`, în loc de a instala o librărie întreagă
(`react-icons` etc.) pentru trei glife.

## 25.4 Footer

Coloană nouă în grid-ul footer-ului (`md:grid-cols-3` → `md:grid-cols-4`),
condiționată de existența datelor (`facebook_url`/`instagram_url`/`address`):
Facebook (nume magazin `STORE_NAME` ca text lângă logo — nu există un câmp
separat „nume pagină Facebook", s-a considerat identic cu numele brandului),
Instagram, adresă (link Maps dacă `google_maps_url` e completat, altfel text
simplu), telefon (`tel:`), email (`mailto:`), program. Plus link „Contact” în
coloana de legături, lângă Termeni/GDPR.

## 25.5 Pagina /contact

`storefront/src/app/[countryCode]/(main)/contact/page.tsx` +
`modules/contact/templates/contact-template.tsx` — pagină statică (server
component, fără formular — nu s-a cerut), bilingvă RO/EN via `next-intl`
(namespace `Contact`, `messages/{en,ro}/contact.json`), 404 dacă `contact-info`
nu e publicat sau lipsește. Stilizată cu tokenii „Vitrina" existenți
(`lamp-panel`, `plate-label`, `font-display`/`text-lamp-ink`, `text-brass` /
`hover:text-brass-deep`, componenta comună `OrnamentDivider`) — vezi
`tasks/11-footer-contact-public.md` §TODO polish vizual, Pas 1. Paginile legale
(`/terms-of-sale`, `/privacy-policy`) rămân neatinse, tot TODO (task 05/18).

## 25.6 Bug găsit: `MedusaService` — pluralizare tip vs. runtime nu coincid pentru cuvinte terminate în „o"

Modelul a fost numit inițial `ContactInfo` (tabel `contact_info`), ca `LegalPage`. La
prima rulare (`GET /admin/contact-info`) a picat cu
`TypeError: service.listContactInfoes is not a function`.

Cauza: `MedusaService` generează numele metodelor CRUD prin pluralizare — dar
**tipurile** TS (`Pluralize<>` din `@medusajs/types`) și **runtime**-ul
(librăria `pluralize` de pe npm) nu folosesc același algoritm. Tipurile aplică
regula generică „cuvânt terminat în -o → +es" (ca `hero → heroes`), deci
`tsc` sugerează `listContactInfoes`. Runtime-ul (`pluralize` din npm) tratează
„info" ca substantiv neregulat/invariant și întoarce `Infos`. Rezultatul:
codul scris ca să treacă de `tsc` (`listContactInfoes`) pica la runtime cu
exact eroarea de mai sus — și invers, codul „corect" la runtime (`listContactInfos`)
pică la `tsc` cu o eroare falsă care sugerează varianta greșită.

Fix: modelul a fost redenumit `ContactDetails` (tabel `contact_details`) —
un cuvânt care se termină deja în „s" pluralizează identic în ambele sisteme
(rămâne neschimbat, ca `ApprovalSettings` din modulul `approval`, deja folosit
în cod). Regulă pentru viitor: **la un model nou, evită nume terminate în
literă care pluralizează neregulat (o, y, f/fe etc.) sau verifică explicit
numele metodei generate rulând serverul (nu doar `tsc`)** — cele două sisteme
de pluralizare din Medusa pot diverge, iar `tsc` nu e o sursă de adevăr aici.

## 25.7 Rollback

`ROLLBACK.md` → „Task 11 — Footer social/contact links + pagină /contact”.
Backup: `rollback/11-footer-contact-public/`.
