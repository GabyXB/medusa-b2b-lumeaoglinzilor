> Parte din documentația proiectului. Index complet: `documentatie/README.md`.

## 34. Email uman de suport pe `contact@lumeaoglinzilor.com` (2026-09-15)

Continuă §33 (relay Brevo pentru emailurile automate ale site-ului). Aici e vorba de
corespondența **umană** de suport clienți — fără cod nou, doar configurare de cont
(Gmail + Cloudflare + Brevo), documentată aici ca referință viitoare.

### 34.1 Primire — Cloudflare Email Routing

`contact@lumeaoglinzilor.com` → forward automat către `lumeaoglinzilor@gmail.com`,
via **Cloudflare Email Routing** (gratuit, doar forward, fără server de mail propriu —
aceeași decizie ca la task 23). Configurat din dashboard Cloudflare: Email → Email
Routing → destination address verificată + routing rule `contact` → Gmail.

### 34.2 Trimitere („Send mail as") — două încercări

**Prima încercare (RESPINSĂ): `smtp.gmail.com` cu App Password.** Owner a configurat
inițial „Send mail as" în Gmail folosind serverul propriu Google (`smtp.gmail.com`,
cont `lumeaoglinzilor@gmail.com`, App Password). **Motiv respingere, diagnosticat live:**
emailurile trimise așa ajungeau automat la spam, pentru că SPF-ul domeniului
`lumeaoglinzilor.com` autorizează doar Brevo ca expeditor — serverele Google nu sunt
autorizate, deci SPF eșuează; DKIM e semnat de `gmail.com`, nu de domeniul propriu →
nealiniat cu `From: contact@lumeaoglinzilor.com`. Practic identic tehnic cu un
spoofing, din perspectiva oricărui filtru antispam.

**A doua încercare (ACTUALĂ): relay Brevo, aceleași credențiale ca la §33.** Rezolvă
problema de aliniere SPF/DKIM (domeniul e deja autentificat la Brevo). Eroare
inițială `535 5.7.8 Authentication failed` la configurare — suspiciune: restricție
„Authorized IPs" pe cheia SMTP Brevo (IP-urile Google, folosite de Gmail la
autentificare, diferă de IP-ul backend-ului care funcționa deja) — **owner a rezolvat-o
singur** (cauza exactă nu a fost confirmată explicit înapoi).

### 34.3 Problemă reziduală: tot ajunge la Junk în Outlook, deși SPF/DKIM/DMARC trec

Verificat live din header-ul real primit (Outlook „View message source"):
`Authentication-Results: spf=pass; dkim=pass (header.d=lumeaoglinzilor.com);
dmarc=pass action=none`, `X-SID-Result: PASS` — **autentificarea e 100% corectă**.
Totuși Microsoft a dat `X-MS-Exchange-Organization-SCL: 6` și `dest:J` (Junk),
pe bază de conținut/reputație, nu de autentificare.

**Cauză identificată, confirmată din documentația Brevo:** orice email trimis prin
relay-ul Brevo (SMTP sau API) primește automat header-ele `List-Unsubscribe` +
`Feedback-ID: ...Sendinblue` — **inclusiv un reply personal 1-la-1**, pentru că Brevo
nu poate distinge tehnic un email tranzacțional/personal de o campanie. Un reply uman
de suport cu antet de dezabonare + amprentă de platformă bulk e exact genul de
mismatch pe care Microsoft îl penalizează. **Nu există fix pe planul Free** — doar pe
Enterprise se poate cere înlocuirea cu `List-Help` (tot nu elimină complet).

**Alte semnale, probabil contributive:** `contact@lumeaoglinzilor.com` e o identitate
„From" complet nouă (fără istoric propriu, separat de `no-reply@`), iar mesajele de
test au fost foarte scurte/generice („hai", „asd") — amândouă cresc riscul de Junk
independent de autentificare.

### 34.4 Alternativă explorată, NEIMPLEMENTATĂ — Brevo „Individual email" (Conversations)

Modulul Conversations al Brevo permite conectarea mailbox-ului real (Gmail/Outlook)
via OAuth; teoretic, trimiterea s-ar face prin infrastructura Gmail însăși (nu prin
relay-ul bulk Brevo), ceea ce ar evita ștampilele `List-Unsubscribe`/`Feedback-ID`.
**Pauzat la cererea owner-ului** — necesită test live în contul Brevo (nu s-a
confirmat dacă alias-ul `contact@...` poate fi ales ca „From" la compunere din
mailbox-ul conectat). De reluat separat dacă problema de Junk persistă.

### Ce rămâne de făcut / de observat

- Marchează manual mesajele vechi de test din Junk ca „Not Junk" la destinatarul de
  test, ca să re-antreneze filtrul.
- Testează cu conținut real (nu mesaje de o linie) — warm-up natural pe măsură ce
  crește volumul de corespondență legitimă.
- Dacă problema persistă și pe termen lung: opțiune de rezervă = cutie poștală reală
  (Google Workspace) pentru `contact@lumeaoglinzilor.com`, în loc de „Send mail as"
  prin relay Brevo — cost recurent, decizie owner.

**Fără cod atins** — totul e configurare de cont (Gmail Settings, Cloudflare
dashboard, Brevo dashboard), în afara repo-ului; niciun rollback de fișiere necesar.

---

## 35. Audit checklist go-live (2026-09-15)

`securitate/09-golive-roadmap-mapare.md` §15 (checklist go-live) a fost re-verificat
punct cu punct, nu doar din memorie — cross-referențiat cu `documentatie/` §19–22
(Faza 1–4 hardening) și verificat direct în `backend/.env`/`medusa-config.ts`. Detalii
și stare completă direct în fișierul checklist-ului (adnotat inline cu `[x]`/`[~]`/`[ ]`
+ sursa fiecărei confirmări), nu duplicate aici.

**Cele mai importante descoperiri din audit** (verificate live, nu presupuse):
- **CORS încă include `localhost`/`docs.medusajs.com`** alături de domeniile reale în
  `backend/.env` — normal cât timp se dezvoltă local, dar **obligatoriu de curățat**
  înainte de lansarea finală (checklist-ul cerea explicit fără ele).
- **Datele emitentului facturii sunt încă placeholder**:
  `INVOICE_ISSUER_NAME=Firma Test SRL`, CUI fals `RO12345678`,
  `INVOICE_ISSUER_EMAIL=facturi@example.com` — **blocant legal**, facturile emise acum
  au date fictive pe ele.
- Restul secțiunii „Aplicație" + hardening backend/infra e confirmat făcut (secrete,
  IDOR, headers, CSP Report-Only, rate-limiting edge, backup criptat, alerte parțiale) —
  vezi checklist-ul pentru detaliu + sursă per punct.

**Neschimbat:** niciun cod nou din acest audit — doar actualizare de documentație/checklist.

## §36 — Curățare CORS pentru producție (2026-09-15)

Prima din cele două descoperiri de mai sus, rezolvată: `STORE_CORS`/`ADMIN_CORS`/
`AUTH_CORS` din `backend/.env` restrânse la originile reale de domeniu, scos
`http://localhost:*`, `http://www.localhost`, `http://panel.localhost`,
`https://docs.medusajs.com`. Decizie owner: acceptabil chiar dacă rupe accesul local
direct prin `localhost`/`panel.localhost` (testarea se face oricum prin domeniul real,
via `cloudflared`). Backend-ul trebuie repornit ca noile valori să fie citite. Detaliu +
backup: `rollback/36-cors-cleanup-prod.md`.

Rămâne nerezolvat din audit: datele placeholder ale emitentului facturii
(`INVOICE_ISSUER_*`) — blocant legal separat, neatins de acest fix.

## §37 — Payment provider PayU CEE/Europe (task 34)

Mutat în fișier propriu, vezi [`25-payu-payment-provider.md`](25-payu-payment-provider.md)
(fișierul curent devenise prea lung cu detaliile de testare).
