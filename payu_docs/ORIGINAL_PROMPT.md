# Prompt original (task complet PayU CEE provider)

Context: Lucrez la un proiect Medusa.js v2 (e-commerce, client din România) și
am nevoie să construiesc un payment provider pentru PayU CEE/Europe (contul
PayU pentru România, NU PayU India), folosind API-ul OpenPayU.

## PAS 1 — Descarcă documentația oficială

Folosește tool-urile MCP TinyFish (fetch_content, până la 10 URL-uri per apel)
pentru a prelua conținutul complet al următoarelor pagini de documentație de pe
https://developers.payu.com/europe/docs/. Salvează fiecare pagină ca fișier
markdown în folderul ./payu_docs/, păstrând structura de secțiuni ca subfoldere
(ex: payu_docs/payment-flows/lifecycle.md, payu_docs/payment-solutions/cards/tokenization/create-token.md).

Listă completă de URL-uri de descărcat (92 pagini):

https://developers.payu.com/europe/docs/
https://developers.payu.com/europe/docs/get-started/
https://developers.payu.com/europe/docs/get-started/set-up-account/
https://developers.payu.com/europe/docs/get-started/set-up-account/register/
https://developers.payu.com/europe/docs/get-started/set-up-account/management-panel/
https://developers.payu.com/europe/docs/get-started/integration-overview/
https://developers.payu.com/europe/docs/get-started/integration-overview/accept-payment/
https://developers.payu.com/europe/docs/get-started/integration-overview/apis/
https://developers.payu.com/europe/docs/get-started/integration-overview/references/
https://developers.payu.com/europe/docs/get-started/payment-methods/
https://developers.payu.com/europe/docs/payment-flows/
https://developers.payu.com/europe/docs/payment-flows/lifecycle/
https://developers.payu.com/europe/docs/payment-flows/auth-and-order/
https://developers.payu.com/europe/docs/payment-flows/capture-and-cancel/
https://developers.payu.com/europe/docs/payment-flows/refunds/
https://developers.payu.com/europe/docs/payment-flows/transaction-retrieve/
https://developers.payu.com/europe/docs/card-payments/
https://developers.payu.com/europe/docs/card-payments/payu-form/
https://developers.payu.com/europe/docs/card-payments/text-form-data/
https://developers.payu.com/europe/docs/card-payments/card-status-codes/
https://developers.payu.com/europe/docs/card-payments/threeds/
https://developers.payu.com/europe/docs/card-payments/threeds/introduction/
https://developers.payu.com/europe/docs/card-payments/threeds/impact/
https://developers.payu.com/europe/docs/card-payments/threeds/api-enhancements/
https://developers.payu.com/europe/docs/card-payments/threeds/soft-declines/
https://developers.payu.com/europe/docs/card-payments/threeds/auth-page/
https://developers.payu.com/europe/docs/checkout/
https://developers.payu.com/europe/docs/checkout/secure-form/
https://developers.payu.com/europe/docs/checkout/secure-elements/
https://developers.payu.com/europe/docs/checkout/order-extension/
https://developers.payu.com/europe/docs/checkout/payment-methods-retrieve/
https://developers.payu.com/europe/docs/checkout/compliance/
https://developers.payu.com/europe/docs/payouts/
https://developers.payu.com/europe/docs/payouts/payouts-panel/
https://developers.payu.com/europe/docs/payouts/payouts-api/
https://developers.payu.com/europe/docs/payouts/payout-retrieve/
https://developers.payu.com/europe/docs/testing/
https://developers.payu.com/europe/docs/testing/sandbox/
https://developers.payu.com/europe/docs/payment-solutions/
https://developers.payu.com/europe/docs/payment-solutions/blik/
https://developers.payu.com/europe/docs/payment-solutions/blik/scenarios/
https://developers.payu.com/europe/docs/payment-solutions/blik/integration/
https://developers.payu.com/europe/docs/payment-solutions/blik/recurring/
https://developers.payu.com/europe/docs/payment-solutions/blik/support-services/
https://developers.payu.com/europe/docs/payment-solutions/blik/testing/
https://developers.payu.com/europe/docs/payment-solutions/cards/
https://developers.payu.com/europe/docs/payment-solutions/cards/account-funding-transaction/
https://developers.payu.com/europe/docs/payment-solutions/cards/card-installments/
https://developers.payu.com/europe/docs/payment-solutions/cards/card-data-api/
https://developers.payu.com/europe/docs/payment-solutions/cards/tokenization/
https://developers.payu.com/europe/docs/payment-solutions/cards/tokenization/create-token/
https://developers.payu.com/europe/docs/payment-solutions/cards/tokenization/charge-token/
https://developers.payu.com/europe/docs/payment-solutions/cards/tokenization/retrieve-and-delete-token/
https://developers.payu.com/europe/docs/payment-solutions/cards/tokenization/external-threeds/
https://developers.payu.com/europe/docs/payment-solutions/cards/digital-wallets/
https://developers.payu.com/europe/docs/payment-solutions/cards/digital-wallets/apple-pay/
https://developers.payu.com/europe/docs/payment-solutions/cards/digital-wallets/click-to-pay/
https://developers.payu.com/europe/docs/payment-solutions/cards/digital-wallets/google-pay/
https://developers.payu.com/europe/docs/payment-solutions/cards/digital-wallets/visa-mobile/
https://developers.payu.com/europe/docs/payment-solutions/cards/moto/
https://developers.payu.com/europe/docs/payment-solutions/cards/recurring/
https://developers.payu.com/europe/docs/payment-solutions/credit/
https://developers.payu.com/europe/docs/payment-solutions/credit/installments/
https://developers.payu.com/europe/docs/payment-solutions/credit/paylater/
https://developers.payu.com/europe/docs/payment-solutions/credit/widget/
https://developers.payu.com/europe/docs/payment-solutions/cash-on-delivery/
https://developers.payu.com/europe/docs/payment-solutions/payment-link/
https://developers.payu.com/europe/docs/payment-solutions/ropay/
https://developers.payu.com/europe/docs/services/
https://developers.payu.com/europe/docs/services/cards-import/
https://developers.payu.com/europe/docs/services/marketplace/
https://developers.payu.com/europe/docs/services/marketplace/testing/
https://developers.payu.com/europe/docs/services/mass-collect/
https://developers.payu.com/europe/docs/services/micro-donations/
https://developers.payu.com/europe/docs/services/multi-currency/
https://developers.payu.com/europe/docs/collaboration/
https://developers.payu.com/europe/docs/collaboration/referral-program/
https://developers.payu.com/europe/docs/collaboration/payment-facilitator/
https://developers.payu.com/europe/docs/billings/
https://developers.payu.com/europe/docs/billings/ifpp/
https://developers.payu.com/europe/docs/reporting/
https://developers.payu.com/europe/docs/reporting/statements/
https://developers.payu.com/europe/docs/mobile-sdk/
https://developers.payu.com/europe/docs/mobile-sdk/implementation-guide/
https://developers.payu.com/europe/docs/mobile-sdk/implementation-guide/android/
https://developers.payu.com/europe/docs/mobile-sdk/implementation-guide/android/paymethods-retrieve/
https://developers.payu.com/europe/docs/mobile-sdk/implementation-guide/android/mobile-google-pay/
https://developers.payu.com/europe/docs/mobile-sdk/implementation-guide/android/add-card-module/
https://developers.payu.com/europe/docs/mobile-sdk/implementation-guide/android/webview-module/
https://developers.payu.com/europe/docs/mobile-sdk/implementation-guide/android/visual-adjustment/
https://developers.payu.com/europe/docs/mobile-sdk/implementation-guide/android/soft-accept/
https://developers.payu.com/europe/docs/faq

Nu descărca secțiunile Mobile SDK (nu-ți trebuie pentru un backend Medusa)
decât dacă ai nevoie de context general — sunt incluse mai sus pentru
completitudine, dar poți sări peste ele dacă vrei să economisești timp.

De asemenea, încearcă să găsești și să salvezi referința API completă de la
https://developers.payu.com/europe/api/ (probabil e un Swagger/OpenAPI
interactiv — dacă fetch_content nu-l poate citi normal ca markdown, spune-mi
și găsim altă metodă).

## PAS 2 — Studiază două implementări existente ca referință (NU ca sursă de copiat direct)

Am local două plugin-uri Medusa v2 pentru PayU, la following paths:
C:\Users\pavel\Downloads\medusa-plugins-master\medusa-plugins-master\packages\medusa-plugin-payu ,
C:\Users\pavel\Downloads\ts-payu-master\ts-payu-master

Citește-le cu atenție, dar reține:
- Din tax1driver: preiei FORMA configurației (clientId, clientSecret,
  merchantPosId, secondKey) și endpoint-urile OpenPayU v2.1 (/api/v2_1/orders etc.)
  și modul de cache-uire a token-ului OAuth. NU prelua funcția verifyNotification
  ca atare — are un bug real: hardcodează hash-ul pe MD5 și ignoră câmpul
  "algorithm" din headerul OpenPayU-Signature primit efectiv de la PayU, plus
  comparația nu e timing-safe (crypto.timingSafeEqual). Verifică în payu_docs/
  ce algoritmi de semnătură suportă de fapt OpenPayU și cum se alege corect
  (payu_docs/payment-flows/lifecycle.md e cel mai probabil loc).
- Din SAM-AEL: preiei TIPARELE de arhitectură — idempotența webhook-ului cu
  verificare-înainte-de-rezervare, fallback Redis→cache in-memory cu plafon și
  eviction, verificare de sumă în două straturi (self-consistency din webhook +
  verificare autoritativă server-to-server), fail-closed pe câmpuri lipsă,
  retry/backoff cu jitter pe statusuri HTTP retryabile (408/425/429/500/502/503/504),
  și structura suitei de teste. NU prelua formula de hash (merchantKey/merchantSalt,
  udf1-5) sau validarea de telefon indian — sunt specifice PayU India, irelevante
  pentru România.

## PAS 3 — Construiește provider-ul Medusa v2 pentru PayU CEE/România

Bazează-te STRICT pe ce scrie în fișierele din payu_docs/ pe care tocmai le-ai
descărcat (nu pe cunoștințe generale sau presupuneri) pentru:
endpoint-uri exacte, formula de semnătură/hash, headerele necesare, formatul
sumelor, statusurile de comandă și maparea lor.

Implementează un AbstractPaymentProvider complet (initiatePayment,
authorizePayment, capturePayment, refundPayment, cancelPayment,
getPaymentStatus, getWebhookActionAndData), cu:
- Verificare de semnătură corectă (algoritm citit dinamic, comparație timing-safe)
- Idempotență pe webhook (după modelul SAM-AEL, dar cu date specifice OpenPayU)
- Verificare de sumă în două straturi
- Tratare de erori care nu crapă la răspunsuri malformate de la API (spre
  deosebire de bug-ul găsit la tax1driver)
- Teste unitare pentru generarea/verificarea semnăturii, inclusiv cazuri de
  payload alterat

La final, în fiecare bucată de cod netrivială, adaugă un comentariu care indică
din ce fișier din payu_docs/ vine acea informație (ex: // vezi
payu_docs/payment-flows/lifecycle.md pentru schema de statusuri).

## Note de proces (decizii ulterioare ale userului)

- Fără subagenți/forks pentru research — totul rulează pas cu pas în sesiunea
  principală, ca să fie ușor de urmărit și de întrerupt.
- Progresul de scraping se ține în `ramas_scraping.md` (rădăcina proiectului
  sau `payu_docs/`) — de actualizat înainte de orice /compact sau /clear, cu
  exact ce pagini sunt deja salvate și care urmează, ca sesiunea următoare să
  poată continua fără re-lucru.
