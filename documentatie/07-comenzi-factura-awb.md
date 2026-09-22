> Parte din documentația proiectului. Index complet: `documentatie/README.md`.
> Arhiva monolitică originală: `old_documentatie.md`.

## 17. Email automat la livrarea comenzii (task 06)

Când o comandă e marcată ca **livrată**, clientul primește un email de confirmare.

### Cum funcționează

- Atât butonul **„Mark as delivered"** din Admin, cât și job-ul orar
  `sync-colete-online-order-status` (marchează livrarea când Colete Online raportează codul
  `20800`) rulează același workflow `markOrderFulfillmentAsDeliveredWorkflow`, care emite
  evenimentul **`delivery.created`** cu payload `{ id: <fulfillment_id>, no_notification }`.
- **Subscriber nou** `backend/src/subscribers/delivery-created.ts`:
  - ia fulfillment-ul și, prin link-ul `order` (`order_fulfillment`), emailul clientului +
    `display_id`;
  - trimite notificarea `channel: "email"`, template `order-delivered`, prin modulul
    `smtp-notifications` (SMTP existent);
  - scrie `fulfillment.metadata.delivery_email_sent_at` — **guard de idempotență**: dacă
    evenimentul se re-emite, emailul nu se retrimite;
  - respectă `no_notification` (livrare marcată cu „nu notifica clientul" → nu trimite).
- **Template nou** `order-delivered` în `smtp-notifications/templates.ts` — subiect
  „Comanda ta a fost livrată", corp RO cu numărul comenzii (`#<display_id>`). Nu se menționează
  cine a confirmat livrarea (curier vs. manual) — decizie explicită de scope.

### Neatins

Widget-ul `order-courier-widget.tsx`, job-ul de sync, lista de comenzi din Admin. Fără badge
de stare / culori verde-mov.

### Verificat

- `npx tsc --noEmit` în `backend` → fără erori noi (cele 2 pre-existente în `integration-tests`
  și `quote-manage` nu au legătură).
- Rollback: `ROLLBACK.md` → „Email automat la livrarea comenzii (task 06)".

## 18. Factură la finalul comenzii + email de confirmare cu PDF atașat (task 08 Faza 1 / task 09 Partea A)

La plasarea unei comenzi se generează o factură PDF, se salvează în storage, se atașează
la un email de confirmare trimis clientului și e accesibilă din Admin.

### Modul nou `backend/src/modules/invoice`

- Modele: `Invoice` (o factură per comandă — `order_id` unic; serie, număr, `formatted_number`,
  `issued_at`, totaluri + TVA, `payment_method_label`, snapshot-uri json pt. emitent/client/linii,
  `pdf_file_id` / `pdf_url`, `email_sent_at`) și `InvoiceCounter` (secvență per `series+year`).
- `service.ts` → `allocateNumber(series, year)`: `INSERT ... ON CONFLICT (series, year) DO UPDATE
  SET last_seq = last_seq + 1 RETURNING last_seq` — incrementare **atomică**, fără duplicate la
  comenzi concurente. Reset anual implicit (an nou = rând nou, pornește de la 1).
- `pdf.ts` → `renderInvoicePdf()` cu `pdfkit`. Fontul **DejaVu Sans** e inclus gzip+base64 în
  `assets/*.ts` (fonturile standard PDF nu au `ș`/`ț`; `medusa build` nu copiază binare).
- Migrație `Migration20260827160000` — tabelele `invoice`, `invoice_counter` + link
  `invoice_invoice_order_order`.

### Config — `backend/src/lib/invoice-config.ts` + `.env`

Toate variabilele `INVOICE_*` (vezi `.env` / `.env.template`): date emitent (`INVOICE_ISSUER_*`
— **valori de test, de înlocuit**), `INVOICE_SERIES`, `INVOICE_NUMBER_FORMAT`
(`{series}`/`{year}`/`{seq:N}`), `INVOICE_VAT_RATE` (cotă unică, **21%**; dacă checkout-ul nu aplică
TVA și `INVOICE_PRICES_INCLUDE_VAT=true`, se deduce din brut per linie), `INVOICE_PAYMENT_METHOD_LABEL`.

### Linii de factură (fix 2026-08-27)

- `generate-invoice.ts` ia datele cu **`orderModuleService.retrieveOrder`** (cu `select` de
  totaluri) — `query.graph` întorcea totalurile pe linie = `0` (apăreau `0,00` pe factură).
  Numele/CUI firmei client se iau separat prin `query.graph` (modul customer, via link).
- Fiecare linie: `net_unit_price`, `net_total`, `vat_rate` (%), `vat_amount`, `gross_total`.
  Dacă comanda are `tax_lines` reale → se folosesc; altfel TVA-ul se scoate din brut la
  `INVOICE_VAT_RATE`.
- **Transportul** apare ca linie separată (o linie per `shipping_method`, denumirea metodei).
- PDF: tabel stil factură RO — `Nr / Denumire / Cant. / Preț unit. fără TVA / Valoare fără TVA /
  TVA % / Valoare TVA`. Header-ul (`subtotal` / `vat_amount` / `total`) = suma liniilor.
- PDF-urile se salvează în subfolder: `INVOICE_FILE_DIR` (default `facturi`) →
  `backend/static/facturi/` local, prefix `facturi/` în bucket pe S3.

### Flux

- Workflow `src/workflows/invoice/` → `generateInvoiceWorkflow({ order_id })`: dacă există deja
  factură pt. comandă o refolosește (re-descarcă PDF-ul din storage), altfel alocă număr →
  randează PDF → `fileModuleService.createFiles` → creează rândul `Invoice` → link la `order`.
  Compensare: șterge rând + fișier + link. Întoarce `{ invoice, pdf_base64, created }`.
- Subscriber nou `src/subscribers/order-placed.ts` (eveniment `order.placed`): rulează workflow-ul,
  apoi trimite emailul `order-confirmation` (template RO nou în `smtp-notifications/templates.ts`)
  către `invoice.customer_email`, cu PDF-ul atașat. Tot în `try/catch` — o eroare de PDF/email
  **nu blochează comanda**. Idempotent prin `invoice.email_sent_at` + `idempotency_key`.
- **SMTP provider** `smtp-notifications/service.ts` — `send()` mapează acum
  `notification.attachments` (base64) la formatul Nodemailer. Fără atașamente → comportament
  identic cu înainte (verificare email, reset parolă neafectate).

### Admin

- Widget `src/admin/widgets/order-invoice-widget.tsx` (zonă `order.details.side.after`):
  serie/număr, data, stare email, buton „Descarcă PDF"; pt. comenzi fără factură → „Generează factură".
- Rută `src/api/admin/orders/[id]/invoice/route.ts` — `GET` (rândul facturii) / `POST` (generează).

### Neatins / TODO (faze ulterioare)

- **Faza 2** — export contabil SAGA (blocat: formatul exact de import, de confirmat cu contabilul).
- **Faza 3** — RO e-Factura / ANAF: XML UBL 2.1 + trimitere SPV (asincron, queue+retry), storno.
  Se înlocuiește doar `pdf.ts` + `allocateNumber` cu un provider extern (Oblio/SmartBill/SPV),
  fără a atinge workflow/subscriber/admin. **Un PDF generat local nu e suficient legal în RO.**
- Metodă de plată pe factură: acum text fix din env; cardul (last4 + bancă) — la Faza plăți.
### Verificat

- `npx tsc --noEmit` în `backend` → fără erori noi (aceleași 2 pre-existente).
- Migrație rulată local OK; `allocateNumber` testat (secvențial + concurent → numere distincte);
  PDF generat cu diacritice corecte (`ăâîșț`).
- Rollback: `ROLLBACK.md` → „Factură la finalul comenzii (task 08 — Faza 1)".

---

## 19. Factură & AWB vizibile în storefront + AWB automat (task 09 — Partea 1+2)

Extinde secțiunea 18. La `order.placed` se generează factura (18) **și** se creează automat
un fulfillment Colete Online (→ AWB). Clientul primește **două** emailuri: (1) confirmare +
factură PDF la plasare, (2) AWB + tracking când se creează expedierea. Factura și AWB-ul sunt
vizibile în storefront pe pagina de confirmare și în detaliul comenzii din cont.

### Backend
- `src/api/store/orders/[id]/shipping-info/route.ts` — `GET`, auth `customer` +
  verificare `order.customer_id === auth.customer_id`. Întoarce
  `{ invoice: { formatted_number, issued_at, pdf_url } | null, awb: { number, courier, tracking_url } | null }`.
  Middleware în `src/api/store/orders/middlewares.ts` (înregistrat în `src/api/store/middlewares.ts`).
- `src/subscribers/order-placed.ts` — funcția `autoCreateAwb`: dacă comanda **nu** are deja un
  fulfillment Colete Online activ, rulează `createOrderFulfillmentWorkflow` (core) cu toate
  liniile → provider-ul generează AWB în `fulfillment.data.awb`. Tot în `try/catch` — eroare
  curier **nu blochează** comanda (rămâne pe creare manuală din Admin).
  Cantitățile se iau cu `orderModule.retrieveOrder` (query.graph nu populează `item.quantity`).
- `src/subscribers/order-fulfillment-created.ts` — pe `order.fulfillment_created`: dacă
  fulfillment-ul e Colete Online și are AWB → email `awb-created` (template RO nou în
  `smtp-notifications/templates.ts`). Idempotent prin `fulfillment.metadata.awb_email_sent_at`.

### Storefront
- `src/lib/data/orders.ts` → `getOrderShippingInfo(id)` (fetch la ruta store; `null` la orice eroare).
- `src/modules/order/components/order-invoice-awb/index.tsx` — card „Documente & livrare":
  link descărcare factură + nr. AWB + link tracking. Nu randează nimic până nu există măcar unul.
- Montat în `order-completed-template.tsx` (pagina de confirmare) și `order-details-template.tsx`
  (`/account/orders/details/[id]`).

### Pași manuali înainte de test live
- Opțiuni livrare Colete Online create: `npx medusa exec ./src/scripts/setup-colete-online-shipping.ts`.
- `SMTP_*` + `COLETE_ONLINE_*` completate în `.env`.
- AWB automat scade stocul la plasarea comenzii — de confirmat că e comportamentul dorit.

### Verificat
- `npx tsc --noEmit` → `backend` fără erori noi, `storefront` fără erori.
- Câmpurile `query.graph` (fulfillments, labels) validate prin `medusa exec`.
- `createOrderFulfillmentWorkflow` **nu** a fost rulat (ar crea AWB real + scădea stoc) — de testat cu comandă nouă.
- Rollback: `ROLLBACK.md` → „Factură & AWB în storefront + AWB automat (task 09 — Partea 1+2)".

### Neatins / TODO (faze ulterioare)
- **Task 08 Faza 2** — export contabil SAGA (blocat: formatul exact de import).
- **Task 08 Faza 3** — RO e-Factura / ANAF: XML UBL 2.1 + SPV. Se înlocuiește doar `pdf.ts` +
  `allocateNumber`. **Un PDF local nu e suficient legal în RO.**
- Job de retry pentru AWB dacă Colete Online e down la `order.placed` (acum: doar log + manual).
- Trigger AWB alternativ „după încasarea plății" (acum: la plasare, OK pentru ramburs).
