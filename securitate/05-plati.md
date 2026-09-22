> Parte din planul de securitate. Index complet: `securitate/README.md`.
> Arhiva monolitică originală: `old_SECURITATE.md`.

## 7. Plata cu cardul (PayU / Stripe / Netopia) — plan dedicat

> Se scrie acum ca să nu fie „bolted-on" mai târziu. **Regula de aur: datele cardului nu ating
> niciodată serverul nostru.**

### 7.1 Model PCI DSS — alege SAQ-A
| Model | Ce înseamnă | Sarcină PCI | Recomandare |
|---|---|---|---|
| **Redirect / Hosted Payment Page** (PayU „LU" / clasic redirect) | Clientul e trimis pe pagina PayU, revine cu rezultat | **SAQ-A** (minim) | ✅ **Preferat** pentru un magazin mic self-hostat |
| **Hosted fields / iframe** (Stripe Elements, PayU embedded) | Câmpurile de card sunt iframe de la PSP pe pagina ta | SAQ-A / SAQ-A-EP | ✅ OK dacă vrei UX „on-site", CSP corect obligatoriu |
| **Direct API** (cardul trece prin serverul tău) | Colectezi PAN și-l trimiți la PSP | SAQ-D, audit costisitor | ❌ **Niciodată** |

**Decizie recomandată:** PayU **redirect** (SAQ-A). Chiar și așa, completează chestionarul SAQ-A
și menține un ASV scan trimestrial dacă PSP-ul îl cere.

### 7.2 Arhitectură integrare (indiferent de PSP)
```
Client → storefront → backend: creează comandă „pending payment" + payment session
                     ↓
backend → PSP: creează tranzacție (amount, currency, order_ref, return_url, webhook stabilit în panel)
                     ↓
Client → PSP hosted page → plătește
                     ↓
PSP → backend webhook (server-to-server, semnat)  ──►  SURSA DE ADEVĂR pentru „plătit"
PSP → client redirect return_url                   ──►  DOAR UX, niciodată de încredere pentru status
                     ↓
backend: verifică semnătura → verifică suma & moneda & order_ref → marchează plătit (idempotent) → capture workflow Medusa
```

### 7.3 Cerințe de securitate — checklist plăți
| # | Cerință | Detaliu | Prio |
|---|---|---|---|
| P1 | **Verificare semnătură webhook** | PayU trimite hash (OpenPayU signature / `OpenPayu-Signature` header, HMAC-SHA256 cu Second Key). Respinge orice webhook fără semnătură validă. Cheia în `.env`, nu în cod | P0 |
| P2 | **Statusul vine DOAR din webhook** | `return_url` / parametrii de redirect = doar pentru „mulțumim". Nu marca comanda plătită pe baza redirectului | P0 |
| P3 | **Idempotency** | Webhook-ul poate veni de N ori. Cheie: `payu_transaction_id`. Procesare o singură dată (unique constraint / `metadata.payu_processed_at`) | P0 |
| P4 | **Verifică suma & moneda & referința** | Compară `amount`/`currency` din webhook cu comanda. Diferă → alertă + nu confirma. Anti „am plătit 1 RON pt. comandă de 1000" | P0 |
| P5 | **Amount server-side** | Suma trimisă la PSP se calculează exclusiv din coșul server-side | P0 |
| P6 | **HTTPS obligatoriu pe webhook** | Endpoint `/webhooks/payu` doar HTTPS, TLS valid | P0 |
| P7 | **Allowlist IP webhook** (dacă PSP publică range-uri) | În reverse proxy + verificare în app. PayU publică IP-uri notificare | P1 |
| P8 | **Rate-limit + WAF pe `/webhooks/*` și `/checkout`** | vezi §3 — anti card-testing | P0 |
| P9 | **3-D Secure / SCA** | Activează 3DS2 în panelul PSP (obligatoriu SCA în UE). Nu-l dezactiva „pentru conversie" | P0 |
| P10 | **Fără date card în loguri / DB / email** | Loghează doar `transaction_id`, `status`, `last4` (max), `brand`. Niciodată PAN, CVV, expiry. Scrubber pe loguri | P0 |
| P11 | **Secrete PSP** | `PAYU_POS_ID`, `PAYU_MD5_KEY` / `PAYU_SIGNATURE_KEY`, `PAYU_OAUTH_CLIENT_SECRET` — în `.env`, rotație la 90 zile / la orice suspiciune | P0 |
| P12 | **Sandbox vs prod separat** | Config `PAYU_ENV=sandbox|prod`; chei distincte; testează integral pe sandbox | P0 |
| P13 | **Reconciliere zilnică** | Job care compară comenzile „plătite" cu raportul PSP; discrepanțe → alertă | P1 |
| P14 | **Refund / chargeback flow** | Doar din Admin, cu rol dedicat, audit log. Webhook pt. dispute → marchează comanda | P1 |
| P15 | **Timeout / comenzi orfane** | Comenzi „pending payment" > 30 min → expiră automat, eliberează stocul | P1 |
| P16 | **Anti-fraudă** | Reguli: >N încercări eșuate/IP/oră → block; email/telefon nou + sumă mare → review manual; velocity checks. PayU are scoring propriu — activează-l | P1 |
| P17 | **CSP `form-action` / `frame-src`** | Permite doar domeniul PSP la redirect/iframe (§6.1) | P0 |
| P18 | **`payment` Permissions-Policy** | Restrânge la self + domeniul PSP | P1 |
| P19 | **Nu stoca „card on file"** | Dacă vrei plăți recurente/one-click → tokenizare la PSP (PayU „token card"), stochezi doar tokenul PSP, niciodată cardul | P1 |
| P20 | **Test de securitate dedicat pre-lansare plăți** | Pen-test pe fluxul de checkout + webhook (replay, tampering sumă, semnătură falsă, race) | P1 |
| P21 | **Separare responsabilități** | Cine are acces la panelul merchant PayU: 2FA obligatoriu, minim de persoane, fără parole partajate | P0 |
| P22 | **Monitorizare tranzacții** | Alertă pe: spike de refuzuri, spike de refund-uri, tranzacții noaptea, sume rotunde repetate | P1 |

### 7.4 Implementare în Medusa
- Provider de plată custom (`src/modules/payment-payu/`) implementând interfața `AbstractPaymentProvider` din Medusa 2.x (`initiatePayment`, `authorizePayment`, `capturePayment`, `refundPayment`, `getPaymentStatus`, `getWebhookActionAndData`).
- Rută webhook `src/api/webhooks/payu/route.ts` — **fără** `authenticate`, dar cu verificare semnătură ca prim pas; `express.raw()` pe body ca să poți verifica hash-ul pe payload-ul brut.
- Workflow `capture-payment` idempotent; hook pe `order.payment_captured` → confirmare.
- Teste integration: semnătură invalidă → 401; replay → 200 dar fără dublă procesare; sumă modificată → respins.
- `ROLLBACK` dedicat (feature flag `PAYMENTS_ENABLED`).

**Efort integrare completă:** 5–8 zile (provider + webhook + reconciliere + teste + SAQ-A).

---
