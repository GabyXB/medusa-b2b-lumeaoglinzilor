# §24 — Promoții, campanii, vouchere: banner homepage (task 20)

Data: 2026-09-08. Task: `tasks/20-promotii-campanii-vouchere.md`.

## 24.1 Ce exista deja (nu s-a reinventat nimic)

Storefront-ul (Medusa B2B Starter) avea deja, dinainte de acest task:

- **Coduri voucher** — `storefront/src/modules/checkout/components/promotion-code/index.tsx`,
  randat atât în coș (`cart/templates/summary.tsx`) cât și la checkout. Apply/remove,
  badge „automat" vs. „cod", afișare sumă/procent redus (`applyPromotions`/
  `submitPromotionForm` din `lib/data/cart.ts`).
- **Reduceri automate pe prag** (fără cod) — aceeași componentă, aceeași infrastructură;
  promoția se creează din Admin fără `code`, cu `is_automatic: true`.
- **Reducere per produs (Price List)** — `storefront/src/lib/util/get-product-price.ts`
  citește `calculated_price.calculated_price.price_list_type`; `product-price/index.tsx`
  afișează preț tăiat (`line-through`) când `price_type === "sale"`. Se activează 100%
  din Admin → Products → Price Lists → tip „Sale", fără nicio schimbare de cod.
- **Spending limit B2B pe suma redusă** — `backend/src/workflows/hooks/validate-cart-completion.ts`
  calculează plafonul pe `cart.total` (deci după orice reducere/promoție aplicată),
  nu pe subtotal brut.

Admin UI pentru Promotions + Campaigns e nativ Medusa (`/app/promotions`,
`/app/campaigns`) — niciun cod custom.

## 24.2 Ce a lipsit: banner campanie activă pe homepage

Medusa nu expune campaniile (buget + interval `starts_at`/`ends_at`) pe API-ul
`/store/*` implicit (doar pe `/admin/campaigns`). S-a adăugat o rută store minimală,
citire pură (fără workflow — nu e nicio mutație):

```ts
// backend/src/api/store/campaigns/active/route.ts
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const query = req.scope.resolve("query")
  const now = new Date()

  const { data: campaigns } = await query.graph({
    entity: "campaign",
    fields: ["id", "name", "description", "starts_at", "ends_at"],
    filters: {
      starts_at: { $lte: now },
      ends_at: { $gte: now },
    },
  })

  return res.json({ campaign: campaigns[0] ?? null })
}
```

Storefront: `lib/data/campaigns.ts` (`getActiveCampaign()`, prin SDK,
`sdk.client.fetch`) + `modules/home/components/campaign-banner/index.tsx`
(server component, nu randează nimic dacă nu există campanie activă), montat în
`app/[countryCode]/(main)/page.tsx` deasupra `Hero`. Tag de cache `"campaigns"`
adăugat la `PUBLIC_CACHE_TAGS` din `lib/data/cookies.ts` (date publice, identice
pentru toți vizitatorii — același tipar ca `regions`/`collections`/`categories`).

Stiluri din lumea „Vitrina" (`bg-brass`, `text-lamp-surface`, `border-lamp-line`,
vezi §-urile de redesign) — bară plină, nu doar contur, ca să iasă în evidență
peste `Hero`.

## 24.3 Clarificări (răspunsuri utilizator, valabile pentru implementări viitoare)

- Tipuri active acum: coduri voucher + reduceri automate pe prag + campanie cu
  banner homepage. Reduceri B2B pe companie/grup — nu încă (nu a fost cerut).
- TVA: reducerea se aplică pe prețul cu TVA inclus (consistent cu restul
  storefront-ului, vezi `critici_remediation`).
- Interacțiune cu spending limits: deja pe totalul redus, nu pe brut (§24.1).

## 24.4 Rollback

`ROLLBACK.md` → „Task 20 — Promoții, campanii, vouchere (banner homepage)".
Backup: `rollback/20-promotii-campanii-vouchere/`.
