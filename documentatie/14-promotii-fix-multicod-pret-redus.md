# §26 — Promoții: fix crash, coduri multiple la checkout, preț redus tăiat

Data: 2026-09-09. Continuă §24 (`12-promotii-campanii-banner.md`).

## 26.1 Bug: crash la afișarea promoțiilor (`is_automatic` pe `null`)

**Simptom:** `Cannot read properties of null (reading 'is_automatic')` în
`storefront/src/modules/cart/components/applied-promotions/index.tsx`, coșul
și checkout-ul pică complet.

**Cauză:** `deletePromotionsWorkflow` din Medusa face soft-delete pe promoție
dar **nu curăță link-ul de modul `cart_promotion`**. Rămân intrări `null` în
`cart.promotions` (promoția ștearsă nu se mai poate rezolva). Orice `.map`
peste array care accesează un câmp direct crapă.

**Fix pe 3 straturi:**

- **26.1a — null-guards în storefront** (4 locuri):
  - `modules/cart/components/applied-promotions/index.tsx`
  - `modules/checkout/components/promotion-code/index.tsx`
  - `lib/context/cart-context.tsx` — `handleAddPromotionCode`,
    `handleRemovePromotionCode` (filtrare `.filter(Boolean)` pe liste de
    promoții înainte de acces la câmpuri).

- **26.1b — subscriber nou `backend/src/subscribers/promotion-deleted.ts`:**
  ascultă `promotion.deleted`, interoghează entitatea de link `cart_promotion`
  direct prin `query.graph`, elimină link-urile orfane prin serviciul `link`.
  Previne reapariția la ștergeri viitoare de promoții.

- **26.1c — script one-off `backend/src/scripts/cleanup-orphaned-cart-promotions.ts`:**
  rulat o dată pe DB-ul de dev (a găsit + șters 2 link-uri orfane legate de
  `promo_01M20BFJS0J5TKJB8FD0Z36DM3`). Păstrat în repo, ca celelalte scripturi
  de reparație din `src/scripts/` (ex. `fix-inventory-item-titles.ts`). De
  rulat manual dacă apar din nou intrări `null` pe instalări existente.

## 26.2 Coduri de reducere multiple la checkout

**Cererea:** dacă o campanie are deja un cod automat aplicat, trebuia să se
poată introduce **și** un cod manual la pasul de checkout.

**Backend:** nicio schimbare. Ruta core `POST /store/carts/:id/promotions`
acceptă deja array `promo_codes` și folosește `PromotionActions.ADD` — fără
limită artificială de un singur cod.

**Blocajul era 100% în storefront:**
`modules/checkout/components/promotion-code/index.tsx` ascundea formularul de
adăugare cod și butonul de ștergere ori de câte ori
`pathname.includes("/checkout")`.

**Fix:** eliminat gate-ul `isCheckout` (și variabila + importul `usePathname`
rămase neutilizate). Formularul „introdu cod" și butonul de ștergere (doar pe
promoții manuale, `!is_automatic`) apar acum și la checkout. Guard-ul
`isPendingApproval` rămâne — coșurile în așteptare de aprobare nu se editează.

## 26.3 Preț redus cu preț vechi tăiat (documentare comportament existent)

**Funcționează nativ**, fără cod nou, prin **Price Lists de tip „Sale"**.

### Instrucțiuni pas-cu-pas pentru administrator (Admin panel)

Obiectiv: un singur produs să apară în storefront cu prețul vechi tăiat și
prețul nou (redus) lângă el.

**Important:** doar un Price List de tip **„Sale"** produce prețul tăiat.
Dacă editezi direct prețul din pagina produsului (Variants → Prices) sau
folosești un Price List de tip „Override", storefront-ul afișează **doar**
noul preț, fără tăiere.

1. În Admin, meniul din stânga → **Price Lists** → butonul **Create** (dreapta sus).
2. Pasul **Details**:
   - **Type**: alege **Sale** (nu „Override").
   - **Name** / **Description**: ex. „Reducere toamnă — Produs X" (doar pentru
     tine, nu se vede în storefront).
   - **Starts at** / **Ends at** (opțional): dacă le setezi, reducerea apare și
     dispare automat la datele alese. Dacă le lași goale, e activă imediat și
     rămâne până ștergi/dezactivezi lista.
   - **Customer availability**: lasă implicit („all customers") ca reducerea să
     fie vizibilă tuturor. (Aici poți limita la un grup de clienți dacă vrei.)
   - **Next**.
3. Pasul **Products**: caută și bifează **doar produsul** care intră la reducere
   → **Next**.
4. Pasul **Prices**: pentru fiecare variantă a produsului, completează **prețul
   nou (redus)** în coloana valutei/regiunii dorite (ex. `RON`). Completează
   toate valutele în care vinzi produsul; o valută lăsată goală = fără reducere
   în acea regiune.
   - Prețul vechi (cel tăiat) este prețul normal al produsului, îl ia automat —
     nu-l reintroduce aici.
   - Asigură-te că prețul nou este **mai mic** decât cel normal, altfel nu apare
     ca reducere.
5. **Save** / **Publish**. Nu e nevoie de restart sau deploy.
6. Verificare în storefront (fă un refresh; prețurile de produs se cache-uiesc
   per vizitator, fără invalidare automată — dacă nu apare imediat, reîncarcă
   pagina sau, pe dev, repornește serverul storefront):
   - Pagina produsului: prețul nou apare colorat, iar sub el prețul vechi tăiat.
   - Cardul produsului în listă/grilă: prețul vechi tăiat înaintea celui nou.

**Ca să oprești reducerea:** deschide Price List-ul → **Edit** → schimbă
`Ends at` în trecut, sau șterge lista (Delete). Produsul revine la prețul normal,
fără tăiere.

**Reducere pe mai multe produse odată:** același flux, la pasul 3 bifezi mai
multe produse și la pasul 4 le pui prețul redus fiecăruia.

### Ce afișează storefront-ul

`lib/util/get-product-price.ts` citește
`variant.calculated_price.calculated_price.price_list_type`. Când e `"sale"`:

| Loc | Fișier | Afișare |
|---|---|---|
| Preț principal PDP | `modules/products/components/product-price/index.tsx` | preț nou în accent (`text-ui-fg-interactive`) + preț vechi dedesubt cu `line-through` |
| Carduri catalog/grilă | `modules/products/components/product-preview/price.tsx` | preț vechi tăiat înaintea prețului nou |

**Culoarea prețului tăiat:** gri estompat (`text-lamp-muted`), **nu** roșu —
convenție e-commerce: accentul (culoarea vie) merge pe prețul nou, prețul vechi
rămâne discret ca să nu concureze pentru atenție; roșul e rezervat erorilor.
Aliniat tokenul în `product-preview/price.tsx` de la `text-ui-fg-muted` la
`text-lamp-muted` pentru consistență cu lumea „Vitrina" (restul e neschimbat).

### Ce NU are tratament de sale (out of scope, comportament nemodificat)

Buy-box-ul PDP — `product-variants-table/index.tsx`, `product-actions/index.tsx`,
`product-sticky-bar/index.tsx` — afișează doar prețul calculat, fără tăiere.
Doar prețul principal PDP și cardurile din grilă arată sale + strikethrough.

## 26.4 Rollback

Fără backup dedicat (proiectul nu are git — vezi `no_git_repo`). Reversare
manuală:

- §26.1b — șterge `backend/src/subscribers/promotion-deleted.ts`.
- §26.1c — șterge `backend/src/scripts/cleanup-orphaned-cart-promotions.ts`
  (efectul pe DB nu se poate reverti — link-urile orfane erau deja invalide).
- §26.1a / §26.2 — reintrodu gate-urile `isCheckout` și scoate `.filter(Boolean)`
  / null-guards din cele 4 fișiere storefront.
- §26.3 — `text-lamp-muted` → `text-ui-fg-muted` în `product-preview/price.tsx`.
