# task_2026-09-09 — buton „preț automat" inline + analiză regiune România

Grup de lucru pornit pe 2026-09-09. Trei piese, în ordinea de execuție:

| # | Fișier | Ce e | Stare |
|---|---|---|---|
| 01 | `01-buton-pret-automat-inline.md` | Buton „preț automat" în bara grilei de prețuri (pas Variants din creare + `/products/:id/prices`), prin injecție DOM din widget `topbar`. Decizii owner locked (vezi tabel în fișier). Cu documentație completă de reimplementare la un Medusa major nou. | **plan complet, așteaptă GO pentru cod** |
| 02 | `02-analiza-consolidare-regiune.md` | Analiză consolidare regiune. **DECIS de owner (2026-09-09): Opțiunea A — nu se schimbă nimic la regiuni.** Cele 2 regiuni (România/RON + Europe/EUR) rămân; se ascund doar coloanele de preț pe regiune din grilă (parte din task 01). | **închis — opțiunea A** |
| 03 | `03-rollback-esential.md` | Rollback esențial pentru modificări de regiuni. **Nu mai e necesar** (opțiunea A nu atinge regiuni în DB). Rămâne ca șablon dacă se redeschide vreodată. | inactiv (A) |

## Regula de proces (din `CLAUDE.md` + `change_process_feedback`)

- Roadmap + aprobare înainte de cod.
- Rollback documentat înainte de editări.
- Nu se modifică >1 fișier fără outline confirmat.
- Regiunile: „de discutat, nu de decis unilateral în cod" (roadmap Faza 1).

## Stare (2026-09-09)

- **02 (regiune):** DECIS — opțiunea A, nu se atinge nimic în DB. Singurul efect
  practic: coloanele `Price Europe` / `Price România` se ascund din grila de
  prețuri (implementat în task 01).
- **03 (rollback regiune):** inactiv — opțiunea A nu necesită rollback de date.
- **01 (buton preț automat):** DONE + verificat live (2026-09-09). Fișiere:
  `backend/src/api/admin/fx-rate/convert/route.ts` + `fx-rate/validators.ts`,
  `backend/src/modules/fx-rate/currencies.ts`,
  `backend/src/admin/lib/auto-price-injector.ts`,
  `backend/src/admin/widgets/auto-price-injector-widget.tsx`. Doc §28.
  Iterații 2026-09-09:
  1. fix `route.ts` → subfolder `convert/` (calea rutei = calea folderului)
  2. A — scos popup-ul de confirmare. Comportament final: rândul cu cel puțin o
     celulă goală → sursă = prima completată, **suprascrie** restul monedelor de
     pe rând; rândul complet prețuit → neatins; fără popup.
  3. B — butonul apare și pe `/products/:id/variants/:vid/prices`
  4. C — **șters tot lanțul vechi**: widget-card `product-auto-price-widget.tsx`,
     `POST /admin/products/:id/auto-price`, `backend/src/workflows/product/`,
     intrarea din `api/admin/middlewares.ts`. `AUTO_PRICE_CURRENCIES` mutat în
     `modules/fx-rate/currencies.ts`.
  Owner ascunde manual coloanele `Price Europe`/`Price România` din „View".
  **Verificat live 2026-09-09: suprascrierea merge corect.** Task închis.
