# §62 — Eliminare completă PayU (task 34 reversat)

Lotul 1 din 3 al unei cereri owner de curățare: PayU, export SAGA, Analytics
Umami eliminate complet, „ca și cum nu ar fi existat". Acesta e lotul PayU.
Motiv: owner renunță la ideea inițială (extragere plăți+contabilitate într-un
serviciu separat cu pattern Saga) și cere în schimb ștergerea completă a
implementărilor existente, nu o nouă arhitectură.

## Ce s-a șters

**Backend:**
- Tot modulul `backend/src/modules/payu/` (service, client, signature,
  idempotency, session-lookup, status-map, amount, types, migrația
  `Migration20260916120000` care crea tabela `payu_webhook_claim`, testele
  unitare).
- Ruta `backend/src/api/store/payment-sessions/[id]/order-status/route.ts`
  (exista doar pt. polling-ul paginii de retur PayU).
- `backend/src/api/payu-webhook-rate-limit.ts` + testul lui.
- Blocul PayU din `medusa-config.ts` (`[Modules.PAYMENT].options.providers`
  golit — provider-ul „system"/manual rămâne auto-înregistrat de Medusa,
  necondiționat, cu `id: "default"`; nu era o intrare explicită în config).
- Ruta `/hooks/payment/payu_payu` + rate limiter-ul ei din `middlewares.ts`.
- Variabilele `PAYU_*` din `backend/.env` (credențiale sandbox reale) și
  `backend/.env.template`.

**Storefront:**
- Pagina `storefront/src/app/[countryCode]/(main)/order/payu-return/` întreagă.
- `storefront/src/modules/order/templates/payu-return-client.tsx`.
- Din `payment-button/index.tsx`: `PayuPaymentButton` + case-ul `isPayu` din
  switch-ul de metode de plată.
- Din `constants.tsx`: intrarea `pp_payu_payu` din `paymentInfoMap` +
  funcția `isPayu`.
- Din `lib/data/cart.ts`: `checkPaymentSessionOrderStatus` +
  `clearCompletedCartCookie` (foloseau exclusiv de pagina de retur PayU).
- Cheile `payToPayu`/`payuMissingRedirect`/`OrderPayuReturn.*` din
  `messages/{ro,en}/cart-checkout.json`.

**Ce a rămas neschimbat intenționat:**
- Comentariile din `cookies.ts` (`sameSite: "lax"` pe `_medusa_jwt`/
  `_medusa_cart_id`) — generalizate să nu mai menționeze PayU explicit, dar
  valoarea `"lax"` NU a fost revertită la `"strict"`: e o postură sigură
  oricum (blochează tot ce contează pt. CSRF), iar revenirea la `"strict"`
  ar fi o schimbare de comportament neceută, nu parte din curățare.
- `documentatie/25`, `documentatie/27`, `rollback/37`, `rollback/39`,
  `tasks/34-payu-cee-payment-provider.md`, `payu_docs/` — rămân ca istoric,
  nu se șterg (regula „istoricul nu se editează").

## Efect asupra checkout-ului

Fără PayU, `providers: []` în config → singura metodă de plată rămasă e
`pp_system_default` („Plată la ramburs"), deja gestionată de
`ManualTestPaymentButton`/`isManual` din `payment-button/index.tsx` — nu a
fost nevoie de cod nou pt. asta, era deja acolo.

## Verificare

`npx tsc --noEmit` curat pe storefront; pe backend, singura eroare rămasă
(`set-stock-acasa-la-abel.ts:43`) e preexistentă, nelegată de PayU.

**Update DB (owner a confirmat că pot atinge Postgres):** checkout-ul tot
arăta `pp_payu_payu` după ștergerea codului — `/store/payment-providers`
citește direct din tabela link `region_payment_provider`, fără să filtreze
după `is_enabled`, iar Medusa nu curăță automat rândurile la scoaterea unui
provider din config. Șters `region_payment_provider` (1 rând) + `payment_provider`
(1 rând, `pp_payu_payu`) + `DROP TABLE payu_webhook_claim` (orfană, 0 rânduri)
+ rândul din `mikro_orm_migrations`. Backup CSV în `rollback/58-eliminare-payu/db/`.

Rollback: [`rollback/58-eliminare-payu/README.md`](../rollback/58-eliminare-payu/README.md).

Lotul 2 (export SAGA) și lotul 3 (Analytics Umami) urmează separat.
