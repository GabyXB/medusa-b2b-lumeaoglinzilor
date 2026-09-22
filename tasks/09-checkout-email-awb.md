# 09 — Checkout: email confirmare + factură & AWB (vizibile în storefront)

Status: **IMPLEMENTAT (Partea 1 + Partea 2), de verificat live.** Vezi `documentatie.md` §19
și `ROLLBACK.md` → „Factură & AWB în storefront + AWB automat".
Checkbox-urile de mai jos sunt bifate în implementare; roadmap-ul rămâne ca referință.

## Cerință (user, actualizată 2026)
La finalizarea unei comenzi:
1. Email confirmare comandă cu **factura PDF atașată** — ✅ făcut (task 08 Faza 1).
2. Clientul primește și **AWB-ul** comenzii (nr. + tracking).
3. **Factura** trebuie să fie vizibilă și în storefront:
   - pe pagina de confirmare de la finalul checkout-ului (`/order/confirmed/[id]`)
   - în detaliul comenzii din contul clientului (`/account/orders/details/[id]`)
4. **AWB-ul** — la fel: vizibil pe pagina de confirmare și în detaliul comenzii din cont.

## Decizii confirmate de user
| # | Decizie |
|---|---|
| TVA | Factura folosește **taxa calculată de Medusa** per linie. Pentru 21% se actualizează cota din **Tax Region** în admin Medusa (nu din cod). `INVOICE_VAT_RATE` = doar fallback. |
| Email-uri | **Două**: (1) confirmare + factură la `order.placed` — deja există; (2) AWB + tracking când se creează expedierea. |
| Trigger AWB | Fulfillment + AWB se creează automat **la `order.placed`** (OK pentru ramburs). |

---

## Roadmap

### Partea 1 — Factura vizibilă în storefront

**Backend**
- [ ] `backend/src/api/store/orders/[id]/invoice/route.ts` — `GET`, oglindă a rutei admin
  existente. Auth: middleware store + verificare că `order.customer_id === req.auth_context.actor_id`
  (altfel 403). Întoarce `{ invoice: { formatted_number, issued_at, pdf_url } | null }`.
  *(rută nouă, nu extindem allowlist-ul rutei `/store/orders/:id` — nu acceptă câmpuri de modul legat)*
- [ ] `backend/src/api/store/middlewares.ts` — înregistrează middleware-ul rutei (auth client).

**Storefront**
- [ ] `storefront/src/lib/data/orders.ts` — `getOrderInvoice(id)` → `sdk.client.fetch("/store/orders/${id}/invoice")`.
- [ ] `storefront/src/modules/order/components/order-invoice/index.tsx` — card „Factură":
  serie/număr + buton „Descarcă factura PDF" (`<a href={pdf_url} target="_blank">`).
  Dacă nu există factură → nu randează nimic.
- [ ] Montare în:
  - `storefront/src/modules/order/templates/order-completed-template.tsx`
  - `storefront/src/modules/order/templates/order-details-template.tsx`

### Partea 2 — AWB automat + email + storefront

**Backend — generare AWB**
- [ ] `backend/src/workflows/order/workflows/create-order-awb.ts` — `createOrderAwbWorkflow({ order_id })`:
  - verifică idempotent: dacă comanda are deja un fulfillment cu provider `colete-online*` → skip
  - altfel `createOrderFulfillmentWorkflow` (core) pentru toate liniile comenzii → provider-ul
    Colete Online întoarce AWB în `fulfillment.data.awb` + `labels[].tracking_number`
- [ ] `backend/src/subscribers/order-placed.ts` — după factură/email, rulează și
  `createOrderAwbWorkflow` în `try/catch` (o eroare Colete Online **nu blochează** comanda;
  se poate relua manual din Admin).
- [ ] Retry: dacă generarea AWB eșuează, se loghează `error` + rămâne pe generare manuală
  din Admin (widget-ul `order-courier-widget.tsx` există deja). *(job de retry automat = opțional, Faza ulterioară)*

**Backend — email AWB (email #2)**
- [ ] `backend/src/subscribers/order-fulfillment-created.ts` — pe `order.fulfillment_created`:
  dacă fulfillment-ul are AWB (`data.awb` / `labels[0].tracking_number`) și provider e Colete Online,
  trimite `notificationModuleService.createNotifications({ template: "awb-created", ... , idempotency_key: "awb-<fulfillment_id>" })`.
- [ ] `backend/src/modules/smtp-notifications/templates.ts` — template nou `awb-created`
  (RO: nr. comandă, curier, nr. AWB, link tracking dacă există).

**Backend — AWB în API store**
- [ ] Extindere rută: fie `GET /store/orders/[id]/invoice` devine `.../shipping-info` și
  întoarce `{ invoice, awb: { number, courier, tracking_url } | null }`, fie rută separată
  `GET /store/orders/[id]/awb`. *(preferăm o singură rută `shipping-info` — un singur fetch în storefront)*

**Storefront — AWB**
- [ ] `storefront/src/lib/data/orders.ts` — extinde `getOrderInvoice` → `getOrderShippingInfo(id)`.
- [ ] `storefront/src/modules/order/components/order-awb/index.tsx` — card „Expediere / AWB":
  nr. AWB + link tracking (dacă există). Fără AWB → „AWB-ul va fi disponibil în curând".
- [ ] Montare în aceleași 2 template-uri (confirmed + details).

---

## Pași manuali / de verificat înainte ca Partea 2 să meargă live
- [ ] Opțiunile de livrare Colete Online există:
  `cd backend && npx medusa exec ./src/scripts/setup-colete-online-shipping.ts` (idempotent).
- [ ] `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` completate în `.env` (altfel emailurile eșuează, prins+logat).
- [ ] `COLETE_ONLINE_*` + `COLETE_ONLINE_SENDER_*` în `.env` (user confirmat: deja puse).
- [ ] Datele emitentului facturii: `INVOICE_ISSUER_*` în `.env` — momentan valori de test.
- [ ] Cota TVA: actualizată în Tax Region (admin Medusa) dacă se dorește 21%.
- [ ] Inventar: crearea automată a fulfillment-ului la `order.placed` scade stocul — de confirmat că e OK.

## Rollback
Se adaugă secțiune nouă în `ROLLBACK.md` înainte de cod (backup subscribers + templates +
store middlewares + fișiere storefront atinse). Dezactivare rapidă = ștergere subscriber /
`order-fulfillment-created.ts` + revert `order-placed.ts`.

## Legături
- [[08-generare-factura-comanda]] (Faza 1 = factura; fix 2026 = `retrieveOrder` + linii transport + TVA per linie)
- roadmap.md Faza 2 (AWB automat)
- suprapunere cu [[06-livrare-confirmata-manual]] (email + stări verde/mov la livrare)
