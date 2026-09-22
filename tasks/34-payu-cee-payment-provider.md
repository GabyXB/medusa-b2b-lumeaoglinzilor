# 34 — Payment provider PayU CEE/Europe (România)

Status: PLAN LIVRAT (research complet: docs PayU + 2 implementări de referință
studiate). Implementare TODO — necesită mai întâi cont PayU activ + confirmare
plan din partea userului înainte de scriere cod (regulă CLAUDE.md).

Research complet salvat local:
- `payu_docs/` — 84 pagini din documentația oficială PayU Europe/CEE
  (`https://developers.payu.com/europe/docs/`) + referința API completă
  (`payu_docs/api-reference/raw.md`). Progres detaliat: `ramas_scraping.md`.
- Fapte tehnice cheie (endpoint-uri, semnătură, statusuri) extrase în
  `ramas_scraping.md`, secțiunea „Fapte tehnice cheie".
- Două implementări de referință studiate (vezi §„Ce am luat din fiecare
  referință" mai jos).

## Cerință (user)

Payment provider Medusa v2 complet pentru **PayU CEE/Europe** (cont PayU
România, API OpenPayU — NU PayU India), implementând integral
`AbstractPaymentProvider` (`initiatePayment`, `authorizePayment`,
`capturePayment`, `refundPayment`, `cancelPayment`, `getPaymentStatus`,
`getWebhookActionAndData`), cu:
- verificare de semnătură webhook corectă (algoritm citit dinamic din header,
  comparație timing-safe),
- idempotență pe webhook,
- verificare de sumă în două straturi (self-consistency + autoritativ),
- tratare robustă a erorilor/răspunsurilor malformate de la API PayU,
- teste unitare pentru semnătură (inclusiv payload alterat).

Fiecare bucată de cod netrivială trebuie să citeze fișierul din `payu_docs/`
de unde vine informația (ex: `// vezi payu_docs/payment-flows/lifecycle.md`).

---

## ⚠️ PREREQUISITE — cont PayU + taxe, ÎNAINTE de a putea testa în producție

Codul se poate scrie și testa integral pe **sandbox-ul public PayU** (credențiale
publice, fără cont, vezi `payu_docs/testing/sandbox.md` — inclusiv un POS public
în **RON**: `pos_id 491057` / `client_secret d807005b11ca38eea8a3c1a794635b4f` /
`secondKey bac30a8686d9a31cbc9f3a25553e2f62`).

**⚠️ Verificat live (2026-09-16)**: aceste credențiale RON publice din docs
returnează **401 `invalid_client`/`Bad client credentials`** contra endpoint-ului
real de sandbox (`https://secure.snd.payu.com/pl/standard/user/oauth/authorize`)
— probabil rotite de PayU după ce docs-urile au fost scrapuite. **Codul e verificat
corect**: exact același `client.ts`, aceeași cerere, funcționează perfect cu POS-ul
public **PLN** (`pos_id 300746` / `client_secret 2ee86a66e5d97e3fadc400c9f19b065d`
— vezi `payu_docs/testing/sandbox.md`), inclusiv `createOrder` (302 + JSON cu
`redirectUri`/`orderId`) și `getOrder` roundtrip complete, testate live. Pt
testare manuală end-to-end în RON specific, va trebui fie (a) re-verificate/
re-obținute credențiale RON proaspete din contul de sandbox PayU (înregistrare
gratuită, doar email — `payu_docs/testing/sandbox.md`), fie (b) testat provizoriu
cu POS-ul PLN (schimbă doar `currencyCode`/`environment` credentials, codul
providerului nu are nimic hardcodat pe valuta RON în afara verificării explicite
din `initiatePayment`, care poate fi ocolită temporar pt acest test).

Pentru **producție** (bani reali) e nevoie de cont PayU propriu, cu următorul flux (din
`payu_docs/get-started/set-up-account/register.md` + `management-panel.md`):

### Pașii de cont (owner)

1. **Înregistrare** — pe pagina de producție PayU (sau prin reprezentant de
   vânzări PayU). Se colectează: date firmă (nume complet, formă juridică,
   CUI/echivalent NIP, adresă), date persoană autorizată (nume, email, telefon,
   PESEL/echivalent sau data nașterii), date website (URL, obiect de activitate).
2. **Documente** — scan CI al persoanei autorizate + documente firmă (act
   constitutiv / extras registru comerț) — cerințele exacte diferă după forma
   juridică (SRL, PFA, etc. — vezi tabelul complet din pagina de register).
   Pot fi atașate și ulterior, din panoul de administrare.
3. **Acceptare contract** — generat automat din datele introduse.
4. **Taxă de activare** — **plătibilă prin transfer bancar rapid, DIN CONT
   BANCAR DE FIRMĂ** (PFA poate folosi cont personal al titularului).
   ⚠️ Documentația NU publică suma exactă a taxei/comisionului — spune explicit
   „verifică lista de prețuri pe pagina de business PayU" sau „întreabă
   reprezentantul de vânzări". **Nu pot confirma un cuantum fără să-l inventez
   — cere oferta comercială direct de la PayU** (comisioanele per-tranzacție
   sunt de regulă negociate individual, în funcție de volum/business).
5. **Tranzacție de verificare** — după plata taxei, contul rămâne
   „neverificat" până la o primă tranzacție reală, cu plafon de verificare de
   **2500 PLN**. Tranzacția rămâne în „waiting for collection" — **nu trimite
   comenzi către client înainte ca statusul să devină „ended"**.
6. **Creare Shop** — în panoul de administrare (`Online Payments → My Shops →
   Add shop`), fiecare shop are o singură valută fixă (deci pt RON, shop-ul
   trebuie creat explicit cu RON). Limită: max 3 shop-uri până la activarea
   completă a firmei.
7. **Creare POS** (Point of Sale) pe shop — alege tipul **REST API (Checkout)**,
   NU „Classic API" (deprecated/nedezvoltat activ). Fiecare POS generează:
   - `client_id` — identificatorul POS-ului,
   - `client_secret` — cheia de autorizare OAuth,
   - **„Second key" (secondKey)** — separat, vizibil în configurația POS-ului,
     folosit STRICT pentru verificarea semnăturii webhook-urilor (nu pentru
     OAuth). Ambele chei nu se distribuie niciodată public.
   - `merchantPosId` = identificatorul numeric al POS-ului (de regulă egal cu
     `client_id`, dar tratează-le ca 2 câmpuri separate în config, așa cum
     apare și în request-urile din docs).
8. **Managementul colectării automate** — implicit "auto-receive" e activ
   (fiecare plată reușită trece automat în `COMPLETED`); poate fi dezactivat
   per metodă de plată din configurația POS-ului dacă vrei capture manual
   (relevant pt fluxul de `capturePayment` — vezi mai jos).

### Ce trebuie să-mi dai tu (owner), înainte de configurarea `.env` de producție

- `PAYU_CLIENT_ID`, `PAYU_CLIENT_SECRET`, `PAYU_MERCHANT_POS_ID`,
  `PAYU_SECOND_KEY` — din panoul PayU, POS-ul de tip REST API creat pe shop-ul
  cu valuta RON.
- Confirmare dacă vrei „auto-receive" activ (plată = capture automat, simplu)
  sau dezactivat (plată = doar `authorized`, tu apeși capture manual din admin
  — necesită un buton/acțiune suplimentară în Admin, NU inclus în planul de
  bază de mai jos, se poate adăuga separat dacă vrei).
- `notifyUrl` public — backend-ul trebuie accesibil din internet la
  `https://<domeniul-tau>/hooks/payment/payu_payu` (verifică path-ul exact
  Medusa pt webhook payment providers) ca PayU să poată trimite notificări.

**Până la finalizarea acestor pași, implementarea și testele se fac exclusiv
pe sandbox** (`payu_docs/testing/sandbox.md`), care nu necesită cont și e
gratuit.

---

## Confirmări tehnice din codul Medusa instalat (v2.17.2, `backend/node_modules/@medusajs/medusa`)

Verificat direct în sursa Medusa (nu presupunere) pt punctele critice de design:

- **Ruta HTTP a webhook-ului**: `POST /hooks/payment/{provider}` există deja
  în core (`dist/api/hooks/payment/[provider]/route.js`) — NU trebuie creată
  de noi. Pt provider-ul nostru cu `id: "payu"`, URL-ul e
  `https://<backend>/hooks/payment/payu_payu` (Medusa concatenează
  `{provider}_{id}` — de verificat exact la implementare, dar convenția
  standard e `<parent_provider>_<id>`).
- **Body brut DISPONIBIL**: ruta construiește evenimentul ca
  `{ provider, payload: { data: req.body, rawData: req.rawBody, headers: req.headers } }`.
  Deci `getWebhookActionAndData` primește atât body-ul parsat (`data`) CÂT ȘI
  body-ul brut (`rawData`) + toate headerele (`headers`, chei lowercase —
  deci citim `headers["openpayu-signature"]`, nu `headers["OpenPayu-Signature"]`).
  **Verificarea semnăturii TREBUIE să folosească `rawData`**, niciodată
  `JSON.stringify(data)` (re-serializarea poate schimba ordinea cheilor/
  spațierea și rupe hash-ul).
- **Procesarea e ASINCRONĂ prin event bus, NU sincronă în request**: ruta
  doar face `eventBus.emit(..., { delay: options.webhook_delay ?? 5000,
  attempts: options.webhook_retries ?? 3 })` și răspunde `200` imediat
  (`dist/subscribers/payment-webhook.js` procesează efectiv evenimentul,
  apelând `paymentService.getWebhookActionAndData(input)`). **Consecință
  importantă**: PayU va primi aproape mereu `200` imediat, INDIFERENT dacă
  procesarea noastră internă reușește — deci mecanismul de retry PayU
  (20 încercări / 72h) se declanșează practic doar dacă ruta însăși
  crapă înainte de `eventBus.emit` (ex. event bus/Redis picat), nu pt erori
  de business din provider. Retry-urile "normale" pt bug-uri tranzitorii vin
  din **event bus-ul Medusa** (`attempts: 3`, delay implicit 5000ms) — deci
  idempotența trebuie să reziste atât la retry Medusa (rapid, ~3x în câteva
  secunde) cât și, mai rar, la retry PayU real (ore/zile).
- **`getWebhookActionAndData` NU trebuie să arunce excepții pt respingeri
  „normale"** (semnătură invalidă, sumă neconcordantă, câmpuri lipsă) — se
  întoarce `{action:"not_supported"}`. O excepție aruncată ar declanșa
  retry-urile event bus-ului (util doar pt erori tranzitorii reale, ex. DB
  indisponibilă temporar — NU pt un webhook fals/atacat, care va eșua
  identic de 3 ori degeaba).
- **Dacă `processedEvent.data.session_id` lipsește, evenimentul e IGNORAT
  silențios** (`payment-webhook.js` linia ~19: `if (!processedEvent.data?.session_id) return`) —
  deci ORICE acțiune pe care vrem să o vedem procesată (captured/authorized)
  TREBUIE să întoarcă `session_id` valid, altfel dispare fără urmă (nici
  eroare, nici log din partea Medusa).
- Acțiuni care NU declanșează `processPaymentWorkflow` (doar sunt înregistrate,
  fără efect pe cart/order): `not_supported`, `canceled`, `failed`,
  `requires_more`, `pending_authorization`, `pending`. Doar `captured`/
  `authorized` avansează fluxul de finalizare comandă — comportament nativ
  Medusa, nu ceva ce implementăm noi.
- **CORECȚIE (verificat direct în `@medusajs/modules-sdk/dist/loaders/utils/load-internal.js:123-130`):
  `container.resolve(Modules.CACHE)` NU funcționează dintr-un payment provider.**
  Fiecare module provider primește un container DI **nou și izolat**
  (`createMedusaContainer()`), NU un copil al containerului rădăcină al
  aplicației. Doar o listă fixă e copiată în el: `MANAGER`, `CONFIG_MODULE`,
  `LOGGER`, `PG_CONNECTION`, `Modules.EVENT_BUS`, `Modules.CACHING` (atenție:
  `"caching"`, un modul intern diferit de `Modules.CACHE` = `"cache"`, cel
  folosit de `cache-redis`/`cache-inmemory` din `medusa-config.ts`).
  Pattern-ul din `colete-online/index.ts` (`container.resolve(Modules.CACHE)`)
  funcționează DOAR pt că e apelat dintr-un API route (`req.scope`, container
  complet al request-ului) — comentariul din acel fișier chiar spune explicit
  „provider constructors only receive `{ logger }`". `getWebhookActionAndData`
  e apelat de `PaymentModuleService` direct cu doar payload-ul (`payment-module.js:696-698`
  → `payment-provider.js:131-133`), fără container/context — deci nu există
  echivalentul „construiește clientul în route, injectează-l" ca la
  `colete-online`. **Consecință**: idempotența webhook NU poate folosi
  `Modules.CACHE`. Ce e garantat disponibil în containerul local al
  provider-ului: `PG_CONNECTION` (Postgres e dependință obligatorie Medusa,
  mereu prezent) — vezi decizia de idempotență revizuită mai jos.
- **Detaliu de implementare confirmat la scriere (`service.ts`)**: `this.container`
  din `AbstractPaymentProvider` NU e un container cu `.resolve()`, ci
  *cradle*-ul awilix (proxy bazat pe acces de proprietate) — confirmat din
  `abstract-payment-provider.d.ts` (`container: Record<string, unknown>`) și
  din `load-internal.js` (`new moduleProviderService(localContainer.cradle, ...)`).
  Acces corect: `this.container[ContainerRegistrationKeys.PG_CONNECTION]`,
  NU `this.container.resolve(...)` (care ar arunca la runtime — `.resolve`
  nu există pe un cradle). Diferă de middleware-ul Express de rate-limiting
  (`req.scope`), care E un container real cu `.resolve()`.

## Ce am luat din fiecare referință (research Pas 2, detaliat în `ramas_scraping.md`)

**Notă**: etichetele din promptul inițial ("tax1driver"/"SAM-AEL") erau
inversate față de conținutul real al celor 2 repo-uri locale. Aici sunt
numite după conținutul lor real, nu după etichetele inițiale:

- **`ts-payu-master`** (SDK generic PayU CEE, `src/PayU.ts` + `endpoints.ts` +
  `auth/OAuth.ts`): forma configului (`clientId, clientSecret, merchantPosId,
  secondKey`), toate endpoint-urile REST v2.1, cache-uirea token-ului OAuth
  in-memory cu `expiry: Date` (refetch doar după expirare — `OAuth.ts:74-85`).
  **NU** se preia `verifyNotification` (`PayU.ts:655-677`) — bug confirmat:
  verifică doar că `algorithm` există, apoi hardcodează necondiționat
  `md5`, și compară cu `===` (nu `crypto.timingSafeEqual`).
- **`medusa-plugin-payu`** (plugin Medusa real, dar pt PayU **India** —
  `src/providers/payu/service.ts` + `config.ts`): tiparul de idempotență
  webhook (check-before-reserve), fallback cache Redis→in-memory cu plafon +
  eviction FIFO, lista exactă de coduri HTTP retryabile
  `[408,425,429,500,502,503,504]` (`config.ts:6-8`), verificare de sumă în
  două straturi (self-consistency din payload + autoritativ din API),
  fail-closed pe câmpuri lipsă, structura suitei de teste (`node:test` cu
  roundtrip semnătură + payload alterat). **NU** se preia formula de hash
  `merchantKey|txnid|...|salt` (SHA512, India) și nici `sanitizeIndianPhone`.
- **Diferență importantă față de ambele referințe**: acest proiect are deja
  `Modules.CACHE` din Medusa configurat cu fallback automat Redis/in-memory
  după `REDIS_URL` (`backend/medusa-config.ts:154-159`) — deci pt idempotență
  webhook folosim `container.resolve(Modules.CACHE)` (pattern deja folosit în
  `src/modules/colete-online/index.ts:17`), NU reimplementăm cache Redis brut
  cu `ioredis` ca în referință (ar adăuga o dependență nouă, redundantă).

## Decizii tehnice (din `payu_docs/`, cu sursă citată)

| Temă | Decizie | Sursă |
|---|---|---|
| Bază URL | `https://secure.payu.com` (prod) / `https://secure.snd.payu.com` (sandbox) | `payment-flows/auth-and-order.md` |
| OAuth | `POST /pl/standard/user/oauth/authorize`, `grant_type=client_credentials`, body `application/x-www-form-urlencoded` (fără acest header → 401) | `payment-flows/auth-and-order.md` |
| Cache token | in-memory pe instanța de provider, `expiry = now + expires_in*1000`, refetch doar după expirare | `ts-payu-master/src/auth/OAuth.ts` (pattern), confirmat de `expires_in` în `payment-flows/auth-and-order.md` |
| Creare comandă | `POST /api/v2_1/orders`, redirect automat DEZACTIVAT în clientul HTTP (răspunsul e 302 cu body JSON) | `payment-flows/auth-and-order.md` |
| Retrieve comandă | `GET /api/v2_1/orders/{orderId}`, fără body (RFC 9110, altfel 403) | `payment-flows/auth-and-order.md` |
| Capture | `POST /api/v2_1/orders/{id}/captures`, body gol (full) — NU folosim varianta deprecated `PUT .../status` | `payment-flows/capture-and-cancel.md` |
| Cancel | `DELETE /api/v2_1/orders/{orderId}` — doar comenzi ne-COMPLETED | `payment-flows/capture-and-cancel.md` |
| Refund | `POST /api/v2_1/orders/{orderId}/refunds`, body `{refund:{description[,amount]}}` (fără `amount` = full) | `payment-flows/refunds.md` |
| Retrieve refund | `GET /api/v2_1/orders/{orderId}/refunds/{refundId}` | `payment-flows/refunds.md` |
| Unitate sumă | unitate minoră (bani), EXCEPȚIE HUF (×100 în loc de standard) | `payment-flows/auth-and-order.md` |
| Status comandă (webhook) | `PENDING` / `WAITING_FOR_CONFIRMATION` / `COMPLETED` / `CANCELED` — autoritativ DOAR din notificare, nu din răspunsul sincron | `payment-flows/lifecycle.md`, `testing/index.md` |
| Header semnătură | `OpenPayu-Signature: sender=...;signature=...;algorithm=...;content=DOCUMENT` | `payment-flows/lifecycle.md` |
| Formulă semnătură | `hash(raw_body_notificare + secondKey)`, algoritm citit din câmpul `algorithm` (fail-closed dacă lipsește/necunoscut) | `payment-flows/lifecycle.md` |
| Comparație semnătură | `crypto.timingSafeEqual` pe bufere de lungime egală (nu `===`) | fix aplicat peste bug-ul din `ts-payu-master` |
| Retry HTTP | doar pe `[408,425,429,500,502,503,504]`, backoff exponențial + jitter, NU pe erori 4xx de business | `medusa-plugin-payu/config.ts` (pattern reutilizat) |
| Retry-uri webhook PayU | PayU reîncearcă livrarea notificării de 20 de ori dacă nu răspundem 200 (imediat → 72h) → endpoint-ul nostru TREBUIE idempotent, dar în practică HTTP 200 e trimis mereu de core Medusa înainte de procesare (vezi §„Confirmări tehnice") | `payment-flows/lifecycle.md` + `dist/api/hooks/payment/[provider]/route.js` |
| **Stocare idempotență webhook** (REVIZUIT) | `Modules.CACHE` NU e accesibil din provider (vezi §„Confirmări tehnice" — corecție). Folosim un **tabel Postgres dedicat, mic** (`payu_webhook_claim`: `claim_key` PK, `created_at`), acces via `PG_CONNECTION` (garantat disponibil în containerul local, spre deosebire de `Modules.CACHE`) — `INSERT ... ON CONFLICT DO NOTHING`, verificăm `rowCount`. Alege durabilitate cross-restart (cerință user) în locul unui simplu `Map` in-memory, care s-ar reseta la fiecare restart al procesului. Necesită o migrare mică — **actualizează afirmația din §Rollback** („fără migrare DB necesară" nu mai e corectă). | decizie proprie, corectată după trace-ul codului Medusa |
| TTL cache idempotență webhook | **48h** (nu 24h) — acoperă retry-urile Medusa (3× rapid) ȘI marja pt un retry PayU real întârziat (rar, doar dacă enqueue-ul inițial a eșuat). Curățare: job/cron simplu sau ștergere lazy la fiecare inserare nouă (`DELETE WHERE created_at < now() - 48h`) ca să nu crească tabelul nemărginit | decizie proprie, justificată de comportamentul confirmat mai sus |
| **Backstop dincolo de TTL (48h)** | O notificare foarte întârziată (>48h, scenariu extrem de retry PayU real) ar trece nedetectată de verificarea de duplicat. Impact mic (doar re-confirmă o comandă deja finalizată) — dar pt zero risc, ÎNAINTE de a re-aplica acțiunea verificăm și statusul autoritativ al `payment_session`-ului Medusa direct (via `PG_CONNECTION`/query minimă, sau — mai simplu — dacă statusul local salvat în `data` e deja `captured`/`canceled` final, tratăm ca duplicat oricum, indiferent de cache) | sugestie user, adăugată ca strat suplimentar |
| Status `NEW` (doar la GET retrieve, nu apare ca status de webhook) | mapat la `PENDING` | `payment-flows/auth-and-order.md` (exemplu retrieve) |
| Verificare `merchantPosId` din notificare | comparat cu `options.merchantPosId` configurat — mismatch → `not_supported` (apărare cross-tenant, webhook trimis din greșeală/atac către alt POS) | pattern reutilizat din `medusa-plugin-payu/service.ts` (verificare `webhook.key`) |
| **Verificare `orderId` activ (NOU — strat 0, ÎNAINTE de verificarea de sumă)** | **Gaură de logică identificată de user, reală, nu doar hardening**: la `updatePayment`, o sesiune de plată Medusa poate avea, pe rând, mai multe `orderId`-uri PayU (vechiul, anulat prin `cancelOrder`, apoi unul nou activ — vezi „always fresh id" din §Fișiere). Verificarea de sumă (strat 1) protejează DOAR dacă suma s-a schimbat între cele două comenzi — dacă suma a rămas identică, o notificare întârziată pt comanda VECHE anulată ar trece nedetectată și ar putea confirma sesiunea ca plătită. **Fix + mecanism concret**: `session-lookup.ts` — interogare RAW SQL pe `PG_CONNECTION` (`select id, data from payment_session where provider_id = ? and data->>'orderId' = ?`, tabel/coloane confirmate din `@medusajs/payment/dist/migrations/Migration20240225134525.js`). „Not found" ESTE chiar semnalul „acest orderId nu mai e cel activ" (nicio sesiune nu-l mai referă ca `data.orderId` curent, pt că `updatePayment` suprascrie mereu `data.orderId` cu cel nou) → `not_supported` IMEDIAT, indiferent de sumă, fără să fie nevoie de un istoric separat de orderId-uri vechi. Acest pas vine ÎNAINTE de strat 1 (sumă) în pipeline; `session_id` (cerut de Medusa în `WebhookActionData`) vine direct din `row.id`. **Bug prins la scriere**: filtrul `provider_id` din query trebuie să fie `"pp_payu_payu"` (prefix `pp_` + `identifier` + `_` + `id` al providerului, confirmat în `@medusajs/payment/dist/loaders/providers.js:45`), NU `"payu_payu"` (care e doar path param-ul rutei de webhook — namespace diferit, vezi `payment-module.js:697`: `` `pp_${eventData.provider}` `` face exact această conversie pornind de la path param). O confuzie între cele două ar fi făcut verificarea de orderId să eșueze mereu silențios (niciun webhook COMPLETED/CANCELED nu ar mai fi fost procesat). | sugestie user — gaură reală, nu prezentă în niciuna din cele 2 referințe studiate |
| IP allowlist webhook (defense-in-depth) | Strat suplimentar, NU substitut al verificării de semnătură (care rămâne singura verificare fail-closed din punct de vedere criptografic). `ts-payu-master` avea `isIpValid()` — comparare cu IP-urile publicate oficial de PayU pt prod/sandbox. Adăugăm verificare **non-blocantă implicit** (doar log warning dacă IP-ul nu e în listă) — fail-closed pe IP ar fi riscant dacă PayU își schimbă infra fără preaviz și documentația nu garantează o listă stabilă/completă; poate deveni blocantă printr-un flag de config dacă lista se confirmă stabilă în timp. Reduce zgomotul de la scanere/boți pe endpoint-ul public. | sugestie user, adaptată (non-blocking by default) ca să nu introducem un fail mode nou pe o sursă nesigură (IP-uri PayU nepublicate ca listă garantată în `payu_docs/`) |
| **Rate limiting pe `/hooks/payment/payu_payu` (REVIZUIT — 2 straturi)** | **Strat 1 (infra, prima linie)**: `infra/nginx` (deja existent, vezi memoria „nginx reverse proxy") cu `limit_req` dedicat pe acest path — respinge floodul brut înainte să ajungă la Node, cel mai ieftin. **Strat 2 (aplicație, NOU)**: middleware Medusa (`backend/src/api/middlewares.ts`, matcher pe `/hooks/payment/payu_payu`) care numără cereri pe IP într-o fereastră glisantă, folosind `Modules.CACHE` (deci Redis-ul deja existent `medusa-redis`, fără dependență nouă) — peste prag → `429`. **Diferență cheie față de limitarea din provider**: un middleware Express rulează cu containerul COMPLET al request-ului (`req.scope`), NU cu containerul izolat al provider-ului — deci `Modules.CACHE` E accesibil aici (spre deosebire de `getWebhookActionAndData`, vezi §„Confirmări tehnice"). Cele două straturi sunt complementare, nu alternative: nginx protejează Node de flood brut, middleware-ul dă apărare per-IP mai fină și portabilă dacă se schimbă reverse-proxy-ul. | sugestie user |
| **`countryCode` în `continueUrl` (REZOLVAT — nu mai e nevoie de el)** | La implementare am renunțat la a include `countryCode` deloc: `continueUrl = ${STOREFRONT_URL}/order/payu-return?session_id=...` (fără prefix de țară). `storefront/src/middleware.ts` (deja existent) redirecționează automat orice URL fără prefix de țară valid, detectând regiunea singur (cookie/header/`NEXT_PUBLIC_DEFAULT_REGION`) — deci nu mai există deloc un `countryCode` necontrolat de validat în provider-ul backend. Rezolvă complet îngrijorarea inițială a user-ului, printr-o construcție diferită, nu printr-o validare adăugată | decizie de implementare, evită problema la sursă |
| **`extOrderId` la creare comandă (CORECTAT)** | = id-ul sesiunii de plată Medusa. Dacă `POST /orders` întoarce `ERROR_ORDER_NOT_UNIQUE`: planul inițial ("apelăm `GET /orders` să regăsim comanda") NU e implementabil — verificat în `api-reference/raw.md` §„Retrieve an Order": endpoint-ul acceptă DOAR `orderId`-ul PayU ca path param, nu există interogare după `extOrderId`. **Fix**: reîncercăm crearea comenzii O SINGURĂ dată cu un `extOrderId` nou derivat (ex. `{sessionId}-r2`) — comanda orfană de la prima încercare (aparent reușită la PayU, dar neconfirmată la noi din cauza unui timeout de rețea) se auto-anulează conform comportamentului documentat PayU („dacă nu se ia nicio acțiune, comanda se auto-anulează după un număr de zile specific metodei de plată" — `lifecycle.md`), inofensiv, pt că `redirectUri`-ul ei nu ajunge niciodată la client (primește doar cel al comenzii noi) | `api-reference/raw.md` §„Retrieve an Order" (corecție) + `payment-flows/lifecycle.md` (auto-cancel) |
| `extRefundId` la refund | generat determinist (ex. hash pe `orderId + refund_request_id_medusa`) și reutilizat la retry, ca să nu dubleze refund-ul dacă `refundPayment` e reapelat | `payment-flows/refunds.md` (recomandare explicită „include extRefundId dacă faci refund-uri repetate") |
| Logging | NU logăm body-ul complet al notificării (conține `buyer.email/phone/firstName/lastName`) — doar `orderId`, `status`, `totalAmount`, rezultatul verificării semnăturii | GDPR, decizie proprie |
| Multi-valută (RON + EUR, ambele regiuni active în proiect) | **Faza 1: DOAR RON.** Un shop/POS PayU = o singură valută fixă; comenzile EUR nu pot folosi acest POS (`ERROR_INCONSISTENT_CURRENCIES`). Provider-ul verifică explicit `currencyCode === "RON"` la `initiatePayment` și respinge cu mesaj clar altfel. Suport EUR = shop/POS PayU separat + config extins (`PAYU_MERCHANT_POS_ID_EUR` etc.) — TODO separat, nu în Faza 1 | `management-panel.md` („each shop is associated with a specific currency") + memoria proiectului „Regions RON vs EUR" |
| Pre-autorizare / capture parțial | **Nu în Faza 1** — necesită configurare specială pe POS din partea PayU (contact cont manager). Se adaugă separat dacă devine cerință | `payment-flows/capture-and-cancel.md` |
| Widget admin (vizibilitate comandă PayU) | **Nu în Faza 1** — se poate adăuga ulterior, după modelul `order-invoice-widget.tsx` (task 08), ca extensie separată | decizie proprie, urmează pattern existent |
| `BACKEND_URL` (bază publică pt `notifyUrl`) | env nou, analog `STOREFRONT_URL` din alte module (`invoice`, `colete-online`) — folosit ca să construim `notifyUrl = ${BACKEND_URL}/hooks/payment/payu_payu` dinamic | pattern existent în proiect |

## Fișiere de implementare

### Modul nou `backend/src/modules/payu/` (urmează tiparul `colete-online`)

- **`types.ts`** — `PayuProviderOptions { clientId, clientSecret, merchantPosId, secondKey, environment: "production"|"sandbox" }`;
  `PayuOrderCreateResponse`, `PayuOrderStatusResponse`, `PayuRefundResponse`,
  `PayuWebhookOrderNotification`, `PayuWebhookRefundNotification` (tipuri
  minime, mapate 1:1 pe schema din `api-reference/raw.md` + exemplele din
  `payment-flows/lifecycle.md` și `refunds.md`).
- **`signature.ts`** —
  `parseOpenPayuSignatureHeader(header: string): { sender, signature, algorithm, content } | null`,
  `verifyOpenPayuSignature(rawBody: string, header: string, secondKey: string): boolean`.
  Mapare `algorithm` (lowercase) → `crypto.createHash`: `md5`, `sha256`,
  `sha384`, `sha512`. Necunoscut/lipsă → `return false` imediat (fail-closed,
  cu log warning). Comparație `crypto.timingSafeEqual` după verificare
  explicită a lungimii egale a buffer-elor.
- **`client.ts`** — `PayuClient`:
  - `constructor(options: PayuProviderOptions, logger)`
  - `private accessToken`, `private tokenExpiry: Date` — cache in-memory.
  - `getAccessToken(): Promise<string>` — refetch doar dacă expirat.
  - `createOrder(order): Promise<PayuOrderCreateResponse>` — `fetch` nativ,
    `redirect: "manual"` (Node fetch suportă asta), parsare defensivă JSON
    (try/catch, niciodată `.json()` direct fără catch).
  - `getOrder(orderId)`, `captureOrder(orderId)`, `cancelOrder(orderId)`,
    `createRefund(orderId, {description, amount?})`, `getRefund(orderId, refundId)`.
  - `private fetchWithRetry(url, init, { retryableStatuses, maxRetries, timeoutMs })` —
    `AbortController` pt timeout, backoff exponențial cu jitter, retry doar pe
    codurile din listă.
  - Toate metodele aruncă `MedusaError` cu `statusCode`/`codeLiteral` din
    răspunsul PayU dacă disponibil, altfel eroare generică cu textul brut al
    răspunsului (niciodată crash pe JSON invalid).
- **`amount.ts`** — `toMinorUnits(amount: BigNumber, currencyCode: string): string`
  și `fromMinorUnits(amount: string, currencyCode: string): BigNumber` —
  conversie folosind `decimal_digits` real al monedei din Medusa (nu
  hardcodăm 100 peste tot), cu excepția explicită HUF documentată în
  `auth-and-order.md`.
- **`status-map.ts`** — `mapOrderStatusToPaymentSessionStatus(status): PaymentSessionStatus`
  conform tabelului de mai sus; `mapPayuStatusCodeToRedirectHint(statusCode)`
  pt `WARNING_CONTINUE_3DS`/`WARNING_CONTINUE_CVV`/`WARNING_CONTINUE_QRCODE`.
- **`service.ts`** — `PayuProviderService extends AbstractPaymentProvider<PayuProviderOptions>`,
  implementează metodele OBLIGATORII + cele suplimentare pe care Medusa le
  poate apela (lista completă, nu doar cele enumerate în cerința inițială):
  - `static identifier = "payu"`, `static validateOptions(options)` — verifică
    toate cele 4 câmpuri obligatorii; verifică și `currencyCode === "RON"`
    disponibil (nu blocant la boot, doar la `initiatePayment`, vezi Faza 1
    multi-valută mai jos).
  - `initiatePayment` — respinge dacă `input.currency_code !== "ron"`
    (case-insensitive) cu mesaj clar (Faza 1 = doar RON). Altfel:
    `createOrder` cu `notifyUrl = ${BACKEND_URL}/hooks/payment/payu_payu`,
    `continueUrl = ${STOREFRONT_URL}/<countryCode>/order/payu-return` (pagină
    de retur, vezi §Storefront mai jos), `extOrderId` = id-ul sesiunii de
    plată Medusa. **Dacă răspunsul e `ERROR_ORDER_NOT_UNIQUE`** (CORECTAT,
    vezi tabelul de decizii): reîncercăm o singură dată cu `extOrderId`
    derivat nou (`{sessionId}-r2`) — NU „recuperare via GET" (endpoint
    inexistent, verificat în `api-reference/raw.md`). Salvează `orderId`,
    `redirectUri`/`qrCode`, suma așteptată (minor units) în `data` întors.
  - `authorizePayment` — `getOrder(orderId)`, mapează statusul; NU presupune
    succes doar din faptul că a fost apelat (statusul autoritativ vine din
    webhook, dar `authorizePayment` poate fi apelat și fără webhook încă
    procesat — tratează `PENDING`/`NEW` ca "așteaptă").
  - `capturePayment` — dacă statusul local e deja `COMPLETED`, întoarce
    succes idempotent fără apel extern; altfel `captureOrder`.
  - `cancelPayment` — dacă statusul local e deja `CANCELED`, idempotent;
    altfel `cancelOrder`; respinge cu mesaj clar dacă local e `COMPLETED`
    (docs: nu poți anula o comandă finalizată, foloseşte refund).
  - `refundPayment` — generează/reutilizează `extRefundId` determinist
    (derivat din id-ul cererii de refund din Medusa, salvat în `data.refunds[]`
    pt reutilizare la retry, pattern din `medusa-plugin-payu/service.ts:448-464`),
    apel `createRefund`.
  - `getPaymentStatus` — din `data` local cache-uit (fără apel extern).
  - `updatePayment` — dacă suma sesiunii se schimbă înainte de finalizare
    (ex. cart update): comanda PayU deja creată NU poate fi modificată in-place
    (nu există endpoint de update sumă pe order draft) → anulează comanda PayU
    veche (`cancelOrder`, best-effort, ignoră eroarea dacă era deja
    finalizată/expirată) și creează una nouă cu `extOrderId` nou (pattern
    „always fresh id" din `medusa-plugin-payu/service.ts:611-692`, adaptat).
  - `deletePayment` — best-effort `cancelOrder` dacă local e încă `PENDING`;
    altfel no-op (nu există „delete" real la PayU, doar cancel/refund).
  - `retrievePayment` — `getOrder(orderId)` fresh din API (spre deosebire de
    `getPaymentStatus`, care e local) — folosit de Medusa la reconciliere
    manuală din admin.
  - `getWebhookActionAndData` — pipeline complet (REVIZUIT — pas de IP la 0a
    non-blocant, pas de `orderId` NOU la 5a, idempotență mutată pe Postgres):
    0. (opțional, non-blocant) verifică IP-ul expeditorului (din `headers`)
       față de allowlist-ul PayU configurat — dacă nu e în listă, doar log
       warning, NU respinge (vezi decizie „IP allowlist" — nu e fail-closed);
    1. extrage `payload.rawData` (Buffer/string) + `payload.headers["openpayu-signature"]`
       (Medusa lowercase-uiește headerele) din `ProviderWebhookPayload`;
    2. `verifyOpenPayuSignature(rawData, header, secondKey)` — eșec →
       `{action:"not_supported"}` + log warning (NU throw, vezi §„Confirmări
       tehnice");
    3. parsează `payload.data` (body deja parsat de Medusa) DOAR după ce
       semnătura pe `rawData` a trecut;
    4. verifică `merchantPosId` din body == cel configurat → altfel
       `not_supported`;
    5. fail-closed dacă lipsesc `orderId`/`status`/`totalAmount`;
    5a. **NOU — strat 0 de business, ÎNAINTE de sumă**: compară `orderId` din
        notificare cu `orderId`-ul curent activ salvat în
        `payment_session.data.orderId` — mismatch (ex. notificare întârziată
        pt o comandă PayU veche, anulată de un `updatePayment` anterior) →
        `not_supported` IMEDIAT, indiferent de sumă (vezi decizie „Verificare
        `orderId` activ" — gaură identificată de user, nu doar hardening);
    6. idempotency claim via `PG_CONNECTION` (tabel `payu_webhook_claim`,
       `INSERT ... ON CONFLICT DO NOTHING` pe cheia
       `{orderId}:{status}:{totalAmount}`), TTL logic **48h** (vezi tabelul
       de decizii — `Modules.CACHE` NU e accesibil aici, corecție confirmată
       în §„Confirmări tehnice") — dacă deja există, `not_supported`
       (duplicat);
    6a. **backstop dincolo de TTL**: dacă statusul local salvat în
        `payment_session.data.status` e deja un status final identic
        (`captured`/`canceled`), tratăm oricum ca duplicat, indiferent de
        rezultatul pasului 6 (acoperă notificări reale >48h, caz extrem);
    7. strat 1 (self-consistency): compară `totalAmount` din notificare cu
       suma așteptată salvată în `payment_session.data`;
    8. strat 2 (autoritativ): dacă strat 1 OK și `status === "COMPLETED"`,
       `getOrder(orderId)` server-to-server înainte de a returna `captured`;
    9. `mapOrderStatusToPaymentSessionStatus` → `WebhookActionResult`, incluzând
       ÎNTOTDEAUNA `session_id` valid pt acțiunile procesate (altfel Medusa
       ignoră evenimentul silențios, vezi §„Confirmări tehnice").
- **`migrations/`** — (NOU, revizuit) o migrare mică pt tabelul
  `payu_webhook_claim` (`claim_key text primary key`, `created_at timestamptz
  not null default now()`), necesară pt idempotență durabilă cross-restart
  (vezi decizia revizuită de stocare) — **actualizează §Rollback**: afirmația
  „fără migrare DB necesară" din planul inițial nu mai e validă.
- **`index.ts`** — `export default ModuleProvider(Modules.PAYMENT, { services: [PayuProviderService] })`.

### Rate limiting aplicație (NOU) — `backend/src/api/middlewares.ts` (+ fișier nou `backend/src/api/payu-webhook-rate-limit.ts`)

- **`payu-webhook-rate-limit.ts`** — middleware Express simplu:
  `rateLimitPayuWebhook(req, res, next)`:
  - `req.scope.resolve(Modules.CACHE)` (accesibil aici, spre deosebire de
    provider — vezi decizia revizuită „Rate limiting");
  - cheie `payu_webhook_rl:{ip}` (IP din `req.ip`, ținând cont de
    `trust proxy`/`X-Forwarded-For` din nginx-ul existent), fereastră fixă
    simplă (ex. max N cereri / 60s, N configurabil printr-o constantă, nu
    hardcodat magic fără explicație);
  - `cache.get`/`cache.set` cu TTL egal cu fereastra — incrementare atomică
    NU e strict necesară aici (fereastră fixă simplă, nu sliding log), deci
    un `get`+`set` best-effort e suficient (nu e stratul critic de securitate,
    semnătura rămâne singura verificare fail-closed pe conținut);
  - peste prag → `res.status(429).end()`, sub prag → `next()`;
  - eroare la `cache.get`/`cache.set` (ex. Redis picat) → **fail-open**
    (`next()` + log warning), NU blocăm webhook-uri legitime din cauza unei
    probleme de infra pe un strat care e doar defense-in-depth secundar.
- **`middlewares.ts`** — adaugă intrare nouă în `routes` array:
  `{ matcher: "/hooks/payment/payu_payu", middlewares: [rateLimitPayuWebhook] }`,
  înainte de procesarea efectivă a rutei core (rulează ca middleware pe orice
  path care se potrivește, inclusiv rute core neregistrate de noi în `src/api`).

### Storefront (`backend/../storefront/src/modules/checkout/` + rută nouă) — NECESAR pt flux funcțional end-to-end

Cerința inițială era strict despre provider-ul backend, dar PayU CEE e un
flux **redirect-based** (nu embedded ca Stripe Elements) — fără partea de
storefront, plata nu poate fi finalizată deloc de un client real:

- Buton/opțiune „Plată cu cardul (PayU)" în pasul de plată al checkout-ului
  (`storefront/src/modules/checkout/components/payment-*`), care după
  `initiatePayment` redirecționează browserul la `redirectUri` primit.
- Pagină nouă de retur `storefront/src/app/[countryCode]/(main)/order/payu-return/page.tsx`
  (sau echivalent rutei existente de order confirmation) care citește query
  params adăugate de PayU pe `continueUrl` (mesaj eroare, `lang`) — vezi
  `payu_docs/testing/index.md` punctul 5 — și afișează stare succes/eroare
  în română, cu retry spre checkout la eroare.
- Tratare `WARNING_CONTINUE_3DS`/`WARNING_CONTINUE_CVV`/`WARNING_CONTINUE_QRCODE`
  — pt Faza 1 (fără tokenizare/card salvat), aceste cazuri apar doar dacă
  clientul e redirecționat direct pe pagina PayU (checkout hosted), unde PayU
  însuși gestionează 3DS — deci **nu necesită cod suplimentar în storefront**
  atâta timp cât folosim integrarea „hosted" (redirect complet), nu
  „transparent"/embedded. De confirmat că rămânem pe integrarea hosted pt
  Faza 1 (mult mai simplu, fără PCI-DSS pe infrastructura proprie).

**Decizie de scop cerută**: storefront-ul de mai sus e inclus în Faza 1
implementare (necesar pt funcționalitate reală) sau rămâne task separat după
ce backend-ul e gata? (recomandare: împreună, altfel provider-ul nu poate fi
testat end-to-end nici măcar pe sandbox).

### Teste (`backend/src/modules/payu/__tests__/`, Jest, convenție `*.unit.spec.ts`)

- **`signature.unit.spec.ts`** — roundtrip generare+verificare pt fiecare
  algoritm suportat (md5/sha256/sha384/sha512); payload alterat (1 caracter
  schimbat în body) → `false`; `algorithm` lipsă → `false`; `algorithm`
  necunoscut (ex. `"sha1"` sau random) → `false`; header malformat (fără
  `;`, fără `signature=`) → `false` fără excepție.
- **`amount.unit.spec.ts`** — `toMinorUnits`/`fromMinorUnits` roundtrip pt
  RON (2 zecimale) și HUF (regula ×100 specială).
- **`status-map.unit.spec.ts`** — toate combinațiile din tabelul de statusuri.
- **`client.unit.spec.ts`** — `fetch` mockuit: token OAuth refolosit până la
  expirare + refetch după expirare; retry doar pe codurile din listă
  (mockuiește 500 apoi 200 → verifică 2 apeluri); NU retry pe 400 (verifică
  1 singur apel + eroare aruncată imediat); `createOrder` cu răspuns
  `ERROR_ORDER_NOT_UNIQUE` → retry automat o singură dată cu `extOrderId`
  nou (`-r2`), nu excepție (CORECTAT — nu mai e „apel de recuperare `getOrder`",
  vezi corecția din tabelul de decizii).
- **`service.unit.spec.ts`** — `getWebhookActionAndData` cu `PG_CONNECTION`
  mockuit (nu `Modules.CACHE`, vezi corecția de mai sus): a doua livrare a
  aceleiași notificări (`orderId`+`status`+`totalAmount` identice, al doilea
  `INSERT ... ON CONFLICT` cu `rowCount: 0`) → `not_supported` (idempotență);
  `merchantPosId` diferit de cel configurat → `not_supported`; câmp lipsă
  (`orderId`/`status`/`totalAmount`) → `not_supported` fără excepție; **NOU**
  `orderId` din notificare diferit de `orderId`-ul activ salvat în
  `payment_session.data` (aceeași sumă!) → `not_supported`, chiar dacă suma
  coincide (testul care acoperă gaura de logică identificată de user); acțiune
  procesată conține mereu `session_id`; refund repetat cu același `refund_id`
  Medusa → același `extRefundId` trimis (nu unul nou); backstop TTL: status
  local deja final (`captured`) + claim absent din tabel (simulare >48h) →
  tot `not_supported` (nu re-procesează).
- **`payu-webhook-rate-limit.unit.spec.ts`** (NOU) — `Modules.CACHE` mockuit
  via `req.scope.resolve`: sub prag → `next()` apelat, `res.status` neapelat;
  peste prag → `res.status(429)` + `next()` NEAPELAT; eroare la
  `cache.get`/`cache.set` → fail-open (`next()` apelat, log warning, NU 429).

### Configurare (`backend/medusa-config.ts`)

Adaugă secțiune nouă `[Modules.PAYMENT]` (nu există deloc momentan în
config — proiectul rulează doar cu provider-ul implicit „system"):

```ts
[Modules.PAYMENT]: {
  resolve: "@medusajs/medusa/payment",
  options: {
    providers: [
      { resolve: "@medusajs/medusa/payment-system", id: "system" },
      ...(process.env.PAYU_CLIENT_ID ? [{
        resolve: "./src/modules/payu",
        id: "payu",
        options: {
          clientId: process.env.PAYU_CLIENT_ID,
          clientSecret: process.env.PAYU_CLIENT_SECRET,
          merchantPosId: process.env.PAYU_MERCHANT_POS_ID,
          secondKey: process.env.PAYU_SECOND_KEY,
          environment: process.env.PAYU_ENVIRONMENT || "sandbox",
        },
      }] : []),
    ],
  },
},
```

(activare condiționată de `PAYU_CLIENT_ID`, ca pattern-ul deja folosit pt
Google Auth și MeiliSearch în același fișier — fără el, comportamentul
existent rămâne neschimbat).

### `.env` — variabile noi

```
PAYU_CLIENT_ID=
PAYU_CLIENT_SECRET=
PAYU_MERCHANT_POS_ID=
PAYU_SECOND_KEY=
PAYU_ENVIRONMENT=sandbox   # sau production
BACKEND_URL=               # bază publică backend, pt notifyUrl (ex. https://api.domeniul-tau.ro)
```

(`STOREFRONT_URL` există deja în proiect, refolosit pt `continueUrl`.)

## Decizii de scop — CONFIRMATE de user (2026-09-16)

1. **Storefront inclus în Faza 1**: DA, împreună cu backend-ul.
2. **Auto-receive**: ACTIV (capture automat la plată reușită).
3. **Integrare „hosted"** (redirect complet către pagina PayU): CONFIRMAT
   pt Faza 1, NU „transparent"/embedded.
4. **Multi-valută EUR**: rămâne TODO separat (Faza 2), nu blocant pentru
   Faza 1 RON-only.

Toate cele 4 decizii de scop au fost confirmate ca „da, recomandarea" —
planul de mai sus reflectă deja aceste alegeri.

## Documentație + rollback obligatorii (CLAUDE.md)

- `documentatie/` — intrare nouă (fișierul curent de grup, sau unul nou dacă
  e plin) descriind provider-ul, deciziile din tabelul de mai sus, și
  discrepanța găsită la research (etichete repo inversate).
- `rollback/` — backup `medusa-config.ts` + `middlewares.ts` dinainte de
  editare + pași de revert: ștergere bloc `payu` din `providers` (sau golire
  `PAYU_CLIENT_ID` din `.env`, provider-ul devine inactiv fără cod eliminat)
  + eliminare intrare `matcher: "/hooks/payment/payu_payu"` din
  `middlewares.ts`. **ACTUALIZAT**: spre deosebire de planul inițial, EXISTĂ
  acum o migrare mică (`payu_webhook_claim`, vezi §Fișiere de implementare —
  necesară pt idempotență durabilă, `Modules.CACHE` nefiind accesibil din
  provider) — rollback complet include și `revertMigration`/drop pe acel
  tabel, documentat explicit ca pas separat (nu doar dezactivare provider).

## Ordine de implementare

`types.ts` → `signature.ts` (+ teste) → `amount.ts` (+ teste) →
`status-map.ts` (+ teste) → migrare `payu_webhook_claim` → `client.ts`
(+ teste) → `service.ts` (+ teste, inclusiv verificarea `orderId` activ și
backstop-ul de idempotență) → `index.ts` → `payu-webhook-rate-limit.ts`
(+ teste) + intrare în `middlewares.ts` → editare `medusa-config.ts` +
`.env.example` → pagină retur + opțiune plată checkout storefront →
notă de configurare `limit_req` nginx (`infra/nginx`, strat 1 de
rate-limiting) → `documentatie/` + `rollback/` → test manual complet pe
sandbox (fără cont necesar) — creare comandă → redirect → plată cu card de
test RON (`payu_docs/testing/sandbox.md`) → verificare webhook + capture
automat → test refund parțial + total → test manual rate-limit (flood pe
`/hooks/payment/payu_payu` → verifică `429` după prag).
