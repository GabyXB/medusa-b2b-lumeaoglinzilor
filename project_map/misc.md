# misc — fișiere semnificative neîncadrate în celelalte grupuri

La scanarea din 2026-09-10 **nimic nu a rămas neclasificat** — tot codul intră în grupurile existente.
Aici se adaugă doar ce nu se potrivește nicăieri, și se semnalează explicit în `00-index.md`.

## Teste (locuiesc lângă codul testat, dar le listăm aici pentru vizibilitate)

| Cale | Rol |
|---|---|
| `backend/integration-tests/http/**/*.spec.ts` | Teste HTTP integrare: `admin/quotes`, `companies`, `quotes`. Boot Medusa real pe `.env.test`. |
| `backend/integration-tests/utils/{admin,store,seeder}.ts` | Helper-e de test (clienți autentificați + seed). |
| `backend/integration-tests/setup.js`, `README.md` | Setup Jest + doc. |
| `backend/src/modules/fx-rate/__tests__/*.unit.spec.ts` | Singurele teste unitare de modul (BNR client + rounding). |

## Arhive / documentație (RO, read-only — vezi `CLAUDE.md`)

Nu sunt mapate fișier cu fișier; `00-index.md` trimite la ele:
`documentatie/`, `securitate/`, `tasks/`, `roadmap.md`, `todo.md`, `critici.md`,
`comenzi.md`, `testare.md`, `PRODUCT.md`, `recap_*.md`,
`harta-fisiere.md` (înlocuit de `project_map/`).
