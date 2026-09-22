# 33 — BIMI: logo lângă emailurile automate (Gmail/Yahoo/Apple Mail)

**Status:** Not started — blocat pe logo (owner îl face) + decizie DMARC enforcement.

## Descriere

Continuă [task 23](23-subdomenii-email-crm.md) (email via Brevo, implementat
2026-09-15, vezi `documentatie/23-checkout-firma-cui-subtotal-tva.md` §33). Owner vrea
ca, odată creat logo-ul site-ului (folosit și ca favicon), să apară și ca "poză de
profil" lângă emailurile trimise din Brevo, în Gmail/Yahoo/Apple Mail — mecanismul se
numește **BIMI** (Brand Indicators for Message Identification).

Documentație oficială Brevo (trimisă de owner, 2026-09-15):
https://help.brevo.com/hc/en-us/articles/27769318543506-Implement-BIMI-to-display-your-logo-next-to-your-emails
— 4 pași, 3 din ei în afara Brevo (DNS/logo/VMC), Brevo doar acceptă un singur selector
BIMI static per cont.

**Stare curentă DMARC** (verificat 2026-09-15): `_dmarc.lumeaoglinzilor.com` =
`v=DMARC1; p=none; rua=mailto:rua@dmarc.brevo.com` (record implicit pus de Brevo la
autentificarea domeniului). `p=none` **nu e suficient** pentru BIMI.

## Pași

- [ ] **Logo** — owner creează logo-ul site-ului (folosit și ca favicon); pentru BIMI
      trebuie exportat/curățat ca **SVG Tiny P/S** (format restrâns, nu orice SVG brut
      din Figma/Illustrator merge direct), de preferat pe fundal plin, pătrat.
- [ ] **Hosting logo** — fișierul SVG găzduit public, accesibil prin HTTPS (ex. pe
      `lumeaoglinzilor.com/bimi/logo.svg` — poate fi servit direct din storefront/CDN,
      fără cod nou de backend).
- [ ] **Decizie + ridicare DMARC** de la `p=none` la `p=quarantine` (recomandat întâi,
      treptat, cu `pct=` mic dacă e nevoie de siguranță) apoi eventual `p=reject`, la
      **100%** din trafic — necesar strict pentru BIMI. **Risc:** emailurile care nu
      trec SPF/DKIM strict aliniat pot fi carantinate/respinse — de verificat alinierea
      înainte de a urca policy-ul (vezi `rua=` — rapoartele DMARC Brevo pot ajuta să
      vedem ce eșuează, dacă ceva).
- [ ] **(Opțional) VMC** — cere marcă înregistrată + cumpărare certificat (Sectigo/
      DigiCert, cost anual) — doar dacă se dorește tick-ul de brand în Gmail; fără el,
      BIMI tot funcționează în Apple Mail/Yahoo cu doar SVG+DMARC strict.
- [ ] **Record DNS nou** `default._bimi.lumeaoglinzilor.com` (TXT):
      `v=BIMI1; l=https://lumeaoglinzilor.com/bimi/logo.svg;` (+ `a=<url VMC>;` dacă
      există VMC).
- [ ] Verificare live: email de test către Gmail/Yahoo/Apple Mail după propagare DNS —
      confirmă apariția logo-ului.

## Note

- Costă/gratuit: BIMI în sine (funcția, în Brevo) — de confirmat dacă e disponibilă și
  pe planul Free Brevo (owner caută documentația exactă, nu era clar din research-ul
  inițial). Restul pașilor (DNS, hosting logo) sunt oricum gratuiți, în afara Brevo;
  singurul cost posibil e VMC-ul opțional.
- Brevo suportă **un singur selector BIMI static per cont** — dacă se trimite vreodată
  de pe alt domeniu din același cont Brevo, ar folosi același logo.
- Nu se implementează nimic până nu există logo-ul + decizia owner-ului pe nivelul de
  enforcement DMARC dorit.
