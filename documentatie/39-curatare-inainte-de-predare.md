# §65 — Curățare înainte de predarea proiectului

Owner a cerut un audit ("ce ar trebui șters înainte de predare"), livrat ca
`de-sters-inainte-de-predare.md` la rădăcină, apoi a decis punct cu punct.
Această secțiune documentează doar ce s-a **executat efectiv**; audit-ul
complet (inclusiv ce a rămas neatins, la decizia owner-ului) e în
`de-sters-inainte-de-predare.md`.

## Decizii owner, per punct din audit

- **§1 (secrete live în `.bak`-uri din `rollback/`)** — owner curăță manual,
  neexecutat de aici.
- **§2 (Cloudflare + `TRANSFER.md`)** — `TRANSFER.md` actualizat: scoasă
  secțiunea stale despre Umami (containere/secrete care nu mai există după
  §64), corectat exemplul `docker save` și mențiunea „analytics în Umami"
  din secțiunea de backup volume. Fișierul de credențiale `cloudflared`
  (`~/.cloudflared/*.json`) e în afara repo-ului, netratabil de aici.
- **§3 (`payu_docs/`)** — owner a decis să-l păstreze. Neatins.
- **§4 (upload-uri suspecte `backend/static/`)** — owner a confirmat direct
  că nu sunt produse reale. Șterse 5 fișiere: `dani motanu.jpg` +
  4 variante `Comunism__ai__2026-02-03_1018.png`. Backup în
  `rollback/62-curatare-predare/static-uploads-test/`.
- **§5 (notițe scratch la rădăcină)** — owner a cerut păstrarea doar a
  `plan_migrare_server.md` și `de_vorbit_cu_contabilul.md`; restul șters:
  `ramas.md`, `plan_control_de_la_distanta.md`, `adaugare_control_local.md`,
  `out.json`, `apple-design-skill/`. (`ramas_scraping.md`, `checklist.md`,
  `report.md`, `report_2026-09-17.md`, `security_audit.md` din audit-ul
  inițial nu mai existau deja pe disc la momentul execuției — dispărute
  între timp, probabil curățate separat.) Backup complet în
  `rollback/62-curatare-predare/`.
- **§6 (date placeholder — facturi test, drafturi legale)** — owner lasă
  intenționat pentru noul owner să completeze. Neatins.
- **§7 (`localitati-master/`, 18M sursă brută consumată)** — owner a cerut
  ștergerea din repo. Mutat (nu șters ireversibil) în
  `rollback/62-curatare-predare/localitati-master/` — derivatul folosit la
  runtime (`storefront/src/lib/data/ro-postal-codes.json`) rămâne pe loc,
  neafectat. `project_map/data-assets.md` actualizat.

## Verificare

`grep` confirmă: niciun cod din `backend/src`/`storefront/src` nu citește
`localitati-master/` la runtime (doar comentarii, actualizate). Fișierele
șterse din `backend/static/` nu erau referențiate — nu s-a verificat legătura
cu produse din DB înainte de ștergere (owner a confirmat direct, fără pasul
de verificare).

Rollback: exista în `rollback/62-curatare-predare/README.md`, dar folderul a
fost șters în întregime la §66 de mai jos — link mort, păstrat ca istoric.

## §66 — Folderul `rollback/` șters complet (owner, explicit)

Owner a cerut separat, în aceeași conversație: „șterge tot ce înseamnă
backup și rollback". Confirmat explicit de două ori (inclusiv că e
ireversibil, fără git) înainte de execuție.

- **`rollback/` (întregul folder, 27M, 93 de intrări)** — șters cu `rm -rf`.
  Asta include TOATE backup-urile istorice ale proiectului, inclusiv cele
  create azi la §64/§65 (PayU, SAGA, Analytics, curățare-predare) — deci și
  `localitati-master/` (mutat acolo la §65 crezând că rămâne ca backup) e
  acum **șters definitiv**, nu doar scos din repo. Rezolvă și §1 din
  `de-sters-inainte-de-predare.md` (secretele din `.bak`-uri) — mecanic,
  fișierele nu mai există (owner a zis totuși că le curăță/rotește separat).
- **`CLAUDE.md`** — regula „orice schimbare → intrare `rollback/`" scoasă din
  §Rules; bulletul `rollback/` din §Project docs scos; mențiunea stale
  `old_ROLLBACK.md`/`old_documentatie.md`/`old_SECURITATE.md` (fișiere care
  nu mai există pe disc) scoasă.
- **`documentatie/README.md`** — notă adăugată la început: toate trimiterile
  „Backup în `rollback/...`"/„Rollback: `rollback/...`" din fișierele §1–§65
  sunt dead links, lăsate neschimbate intenționat (istoric, nu se re-editează).
- **`project_map/`** (7 fișiere: `00-index`, `misc`, `data-assets`,
  `config-and-infra`, `backend-api-routes` ×2, `backend-glue`) — mențiunile
  live către `rollback/<x>.md` scoase (project_map trebuie să reflecte
  structura curentă, spre deosebire de `documentatie/`).
- **`server.md`, `testare.md`, `comenzi.md`** — mențiunile `rollback/`/
  `ROLLBACK.md` scoase (documente operaționale vii, nu istoric).

Rollback al acestei ștergeri: **nu există** — e chiar folderul de rollback.

## §67 — Ghid instalare/rulare (`docs/instalare-si-rulare.md`) + audit env

Document nou, în română, gândit pentru predare: `docs/instalare-si-rulare.md`
— Cerințe preliminare / Mod Manual (pas cu pas, Docker Postgres+Redis, docker
compose nginx+Meilisearch, `.env`, migrații, verificare, troubleshooting) /
Mod Claude (prompt AI-assisted gata de copiat + limitele explicite ale
agentului). Complementează `docs/setup.md` (engleză, referință tehnică pe
variabile), nu-l înlocuiește.

Audit `process.env.*` vs. `backend/.env.template` / `storefront/.env.template`
înainte de scriere: lipseau `TELEGRAM_BOT_TOKEN`/`TELEGRAM_CHAT_ID`
(`src/lib/telegram-alert.ts`, alerte opționale) și variabilele legacy
`MINIO_*` (`src/lib/storage-config.ts`, fallback pentru S3) — adăugate
comentate în `backend/.env.template`, cu explicație. `storefront/.env.template`
lăsat neschimbat: `NEXT_PUBLIC_STRIPE_KEY`/`_PAYPAL_CLIENT_ID`/Umami din cod
sunt leftover mort (PayU eliminat la §62, Umami la §64) — documentarea lor ca
pas de setup ar fi indus în eroare, nu lipsă reală de config.

## §68 — Comandă manuală din admin: livrare Colete Online + adresă editabilă

Pagina custom „Comandă nouă" (`backend/src/admin/routes/orders/create/order-create-form.tsx`,
folosită pentru comenzi telefonice) crea draft order-ul fără `shipping_methods`
deloc — deci `autoCreateAwb()` din `subscribers/order-placed.ts` (§19) eșua
silențios la `order.placed` (try/catch) și comanda rămânea fără curier/AWB.
Adresa era copiată 1:1 din adresa salvată a clientului (sau lipsea complet
dacă clientul nu avea nicio adresă), inclusiv `country_code` netrecut prin
nicio normalizare.

Fix (un singur fișier): formularul are acum câmpuri de adresă complet
editabile (pre-completate din adresa salvată dacă există, dar suprascriabile
— și disponibile chiar dacă clientul n-are nicio adresă salvată), cu
`country_code` fixat mereu la `"ro"` (magazinul livrează doar în România via
Colete Online), plus un `Select` „Curier livrare" populat din
`sdk.admin.shippingOption.list()` filtrat pe `provider_id ===
"colete-online_colete-online"`. La submit, `sdk.admin.draftOrder.create()`
primește acum `shipping_address` complet + `shipping_methods: [{
shipping_option_id }]` — Medusa calculează automat prețul (`price_type:
"calculated"`, vezi `ColeteOnlineFulfillmentService.calculatePrice`, §8b)
folosind adresa trimisă, la fel ca la checkout-ul din storefront. Odată
metoda de livrare prezentă pe comandă, `autoCreateAwb()` o găsește și
generează AWB-ul automat, ca la orice comandă de pe storefront.

Motivul pentru `country_code` fixat (nu doar copiat din adresa clientului):
editarea nativă din Admin a adresei de livrare (`@medusajs/core-flows`
`updateOrderValidationStep`) respinge orice update al cărui `country_code`
nu se potrivește **exact** cu ce e deja pe comandă („Country code cannot be
changed"), iar formularul dashboard-ului ține acel câmp `disabled` — deci
odată ce o comandă are `country_code` lipsă/inconsistent, nu mai poate fi
reparată din admin nativ. Fixarea la `"ro"` la creare elimină scenariul.

