# Task 36 — Unealta "vezi pe peretele tău" (rework)

**Status**: A+B+C IMPLEMENTATE + layout v2 (2026-09-22, documentatie §60–61, rollback 56–57); D (decupare fundal) amânat. Inițial: TODO, separat de redesign-ul PDP (task 28). Nu blochează implementarea noii
pagini de produs — unealta rămâne temporar în forma ei actuală (`product-dimensions`)
până se implementează acest task.

## Context

În timpul discuției de design pentru pagina de produs (`/impeccable`, task 28), owner-ul
a cerut îmbunătățiri semnificative pentru unealta existentă "vezi pe peretele tău"
(componenta `storefront/src/modules/products/components/product-dimensions/index.tsx`).
Machetă de explorare (nefinală, doar pentru discuție de scop):
`https://claude.ai/artifact/NqVT7E3JSiomVMizT9PLKj`.

## Ce s-a decis

1. **Poza oglinzii trebuie decupată din fundal** (nu se poate face automat "din senin").
   Decizie owner: pozele de produs se fac/primesc pe fundal alb/deschis uniform, iar
   eliminarea fundalului se face o singură dată, la încărcarea pozei (procesare server-side),
   nu la fiecare vizitare a paginii. De stabilit la implementare: ce librărie/serviciu face
   eliminarea fundalului (opțiuni: `rembg`/`@imgly/background-removal`, un serviciu extern,
   sau procesare manuală la upload din Admin).
2. **Lățime ȘI înălțime perete**, nu doar lățime — scalarea oglinzii trebuie calculată din
   ambele dimensiuni (constrângerea mai strictă câștigă), nu doar din lățime.
3. **4 scenarii de cameră**: Baie, Dormitor, Dressing, Living — fiecare cu fundal propriu
   și un desen simplu (SVG, stil consecvent cu restul site-ului — linie aurie/brass) al unui
   obiect relevant din acea cameră (chiuvetă/pat+noptieră/dulap/TV pe consolă). Decizie owner:
   ilustrații desenate (SVG, în stilul homepage), NU poze reale (evită costul de licențiere).
4. **Logică legată de variante de produs**: dacă produsul are mai multe dimensiuni
   (variante), oglinda desenată în scenă trebuie să reflecte mărimea **variantei selectate
   curent** de client, recalculată live la schimbarea variantei — nu o valoare fixă a
   produsului. Regula: `mărime desenată = f(dimensiunea variantei alese, lățime+înălțime
   perete introduse)`.

## Ce rămâne de decis la implementare

- Sursa reală a dimensiunilor per variantă (câmpurile native Medusa `width`/`height`/`length`
  există pe `product` — de verificat dacă sunt setate și la nivel de **variantă** sau doar
  produs; dacă sunt doar pe produs, fiecare variantă-dimensiune ar trebui să fie de fapt
  un produs separat în catalogul curent, sau se introduce un câmp de opțiune/metadata dedicat).
- Exact ce librărie de eliminare fundal se folosește (cost, calitate, timp de procesare).
- Dacă desenele de cameră sunt SVG scrise manual (ca în machetă) sau generate/importate.
- Comportament pe mobil (machetă orientativă: sliderele + scena rămân utilizabile la lățime
  de telefon).

## Rollback / documentație

Se creează la implementarea efectivă a acestui task, nu acum (nimic din cod nu s-a schimbat
încă pentru acest task).
