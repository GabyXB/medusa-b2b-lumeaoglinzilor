## §51 — Redesign pagină de produs (PDP): „Vitrina rotativă" (task 28, via `/impeccable`)

Continuare a redesign-ului „Vitrina" (§43–47 în `28-checkout-b2b-approval-cart-rail.md`) —
prima trecere pe pagina de produs (PDP), până acum neatinsă (vezi `ramas.md`).

**Proces**: explorare de direcție prin `/impeccable`, 4 machete complete (nu doar
schematice) construite cu token-urile reale de culoare/font ale site-ului, publicate ca
artefact pentru revizuire de către owner (non-tehnic):
`https://claude.ai/artifact/NqVT7E3JSiomVMizT9PLKj`. Owner a ales varianta
**„Vitrina rotativă"** — galeria de poze domină primul ecran, pe fundal întunecat „dusk"
(aceeași atmosferă ca hero-ul homepage), restul paginii revine la suprafața luminoasă
„lamp".

**Decizie separată de scop, importantă**: în timpul explorării, owner-ul a cerut și un
rework amplu al unelte „vezi pe peretele tău" (decupare poză pe fundal alb, lățime+
înălțime perete, 4 scenarii de cameră desenate — baie/dormitor/dressing/living — și
legătura corectă cu **varianta de produs selectată** curent, nu o dimensiune fixă). Decizie
explicită owner: **acest rework NU intră în redesign-ul vizual** — s-a scos într-un task
separat, `tasks/36-unealta-vezi-pe-perete.md`, ca să nu blocheze implementarea restului
paginii. Unealta (`product-dimensions`) rămâne azi neschimbată, doar repoziționată.

**Implementare** (detalii tehnice + verificare: `rollback/47-redesign-pdp-vitrina-rotativa.md`):
- `templates/index.tsx` — restructurare de layout (galeria iese din grid-ul 2 coloane,
  intră într-o zonă full-bleed pe fundal întunecat, lățime limitată+centrată; restul
  blocului de cumpărare neschimbat funcțional, doar mutat sub o bordură aurie).
- `image-gallery/index.tsx` — doar culori (fundal deschis eliminat, thumbnail-uri
  recolorate pentru fundal întunecat), zero schimbare de logică (săgeți, tastatură,
  index selectat).

**Verificat live, local**: galerie completă, bară sticky, selecție variantă + cantitate +
stoc, tab-uri Descriere/Specificații, produse similare — toate identice funcțional cu
înainte de schimbare (`npx tsc --noEmit` curat).

**Rămâne**: unealta „vezi pe perete" (task 36), restul paginilor din `ramas.md`
(homepage revizuit, coș, checkout).

## §52 — Comutare la „Reflecția" după critică `/impeccable` (aceeași zi)

Owner a respins vizual rezultatul §51 ("arată urat") și a cerut rulare completă
`/impeccable` (critică + fix + verificare finală), cu decizie explicită de a alege
între „Vitrina rotativă" (rămâne, reparată) și „Reflecția" (comutare completă).

**Critică** (2 subagenți independenți — design review + detector/browser, sintetizați):
a găsit un **bug real, nu doar estetic** — orice produs cu o singură valoare per
opțiune (toate cele 40 de produse din catalog, la momentul respectiv) afișa butonul
de cumpărare dezactivat la încărcare. Plus: spațiu gol needesenat în zona întunecată,
etichetă de categorie goală, thumbnail orfan, warning `position` lipsă la `next/image`
(cauza iconiței roșii „1 Issue" din dev). Toate fixate; ambii evaluatori au recomandat
totuși păstrarea structurii „Vitrina rotativă" (fixată), nu comutare la „Reflecția".

**Owner a ales totuși „Reflecția"** — decizie finală, respectată. Implementare: grid
2 coloane simetrice cu linie aurie pe mijloc, ambele coloane într-un panou comun.

**Verificare finală** — finish reviewer dedicat (agent proaspăt, fără context din
sesiunea de build), buclă completă: rundă 1 → `recapture` (lipsea o captură reală
pe mobil — unealta de browser din acest mediu nu poate redimensiona fereastra cu
adevărat; rezolvat printr-un script separat Playwright, nu prin extensie). Rundă 2 →
`fix` (4 probleme: chenar dublu poză/info, coloane inegale ca greutate vizuală,
etichetă „kicker" interzisă de regulile de calitate ale sistemului, lipsă animație de
intrare față de restul site-ului) — toate 4 aplicate și confirmate `resolved`, plus
o a 5-a problemă minoră găsită și fixată direct (panou imbricat în
`product-dimensions`, doar stilizare).

Detalii tehnice complete + listă fișiere: `rollback/48-redesign-pdp-reflectia.md`.

**Notă de proces utilă**: unealta de browser din acest mediu (extensia Chrome) nu
poate produce o captură reală la lățime de telefon (redimensionarea raportează succes
dar captura rămâne pe lățime de desktop) — rezolvat printr-un script Playwright de
sine stătător (`chromium.launch()` + `viewport: {width, height}` + `screenshot()`).
De reținut pentru orice verificare `/impeccable` viitoare care are nevoie de captură
mobilă reală.
