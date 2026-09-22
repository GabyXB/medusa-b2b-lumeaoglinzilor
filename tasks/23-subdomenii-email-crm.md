# 23 — Subdomenii + email panel / CRM (la migrarea pe domeniu)

Status: TODO (needeschis) — propunere întâi, apoi implementare.

## Cerință
1. Separare domeniu în subdomenii — propuneri, apoi implementare; explică dacă e necesar
   și dacă e o idee bună.
2. Creare email panel / integrare CRM open-source sau gratuit, suficient de securizat
   (domeniul e deja cumpărat) — de făcut la momentul migrării pe domeniu.

## Partea 1 — Subdomenii (propunere)
Setup actual local (vezi `nginx_reverse_proxy`): `www.localhost` (storefront),
`panel.localhost` (admin + API).

Propunere producție:
| Subdomeniu | Serviciu | Note |
|------------|----------|------|
| `www` / apex | storefront Next.js | apex → redirect la `www` |
| `panel` (sau `admin`) | Admin Medusa | acces restricționat (IP allowlist / VPN dacă se poate) |
| `api` | API-ul Medusa store/admin | separă cookie-urile de storefront; CORS strict |
| `cdn` / `media` | bucket proxy imagini | `NEXT_PUBLIC_MEDIA_HOSTNAME` |
| `mail` | webmail / email panel | doar dacă hostăm noi mailul |
| `crm` | CRM self-host | opțional |
| `analytics` | Umami/Plausible (task 17) | opțional |

De discutat: e nevoie de `api` separat de `panel`? (mai curat pt. securitate, dar mai mult
setup TLS/nginx). Impact: `NEXT_PUBLIC_MEDUSA_BACKEND_URL`, CORS (`STORE_CORS`, `ADMIN_CORS`,
`AUTH_CORS`), cookie domain, `key-exchange`.

## Partea 2 — Email — ✅ DECIZIE FINALĂ (2026-09-14)

Opțiuni explorate și respinse, cu motiv:
- **Mailcow / Poste.io self-hosted** — respins. Portul 25 (primire) nu poate trece prin
  `cloudflared` (Cloudflare rezervă explicit portul 25 pentru propriul Email Routing, nu
  pentru tunel arbitrar) — ar fi necesitat port forwarding clasic pe routerul de acasă, pe
  un PC încă nehardened (blocul F din `ramas.md`, sărit intenționat). Risc de securitate
  nejustificat pentru beneficiul obținut.
- **Zoho Mail** — respins, nu are plan free disponibil pentru voi (verificat în conversație).
- **Cloudflare Email Routing + Gmail "Send mail as"** — funcțional (confirmat: se poate seta
  alias implicit + reply automat de pe alias), dar respins ca inutil de complex — un cont
  Gmail simplu e considerat suficient de credibil pentru acest business.

**Soluție adoptată — 2 componente, fără server propriu de mail:**
1. **Cont uman**: `lumeaoglinzilor@gmail.com` (cont Gmail normal, folosit direct pentru
   corespondență cu clienții). Zero setup tehnic, zero cost, zero porturi.
2. **Automate din Medusa** (reset parolă, confirmare comandă, factură): relay extern
   **Brevo** (plan free: 300 email/zi, ~9.000/lună — suficient la volumul actual; SES devine
   opțiune doar dacă volumul crește mult, cost $0,10/1.000 email). Modulul
   `backend/src/modules/smtp-notifications` (deja generic, `.env`-driven) nu se schimbă.

**Implementare — DONE 2026-09-15** (vezi `documentatie/23-checkout-firma-cui-subtotal-tva.md`
§33, revert `rollback/29-email-brevo-design.md`):
1. ✅ Cont Brevo + verificare domeniu `lumeaoglinzilor.com` — aprobat de Brevo.
2. ✅ `.env` setat cu credențialele Brevo (`smtp-relay.brevo.com:587`, `SECURE=false`).
3. ⏳ Test live inițial (reset parolă) — a ajuns la Outlook dar **la spam** (reputație
   domeniu nou, normal la primele emailuri). Reparat în același pas: `SMTP_FROM_NAME`,
   alternativă `text`, redesign brand, footer cu date de contact. **Rămâne owner-ul să
   re-testeze** (reset parolă + o comandă completă) ca să confirme că noul conținut
   ajunge la inbox.

**Nu mai e nevoie de**: mailbox pe domeniu propriu, panou self-hosted, integrare Cloudflare
pentru mail, DNS de primire (MX). Rândul `mail` din tabelul de subdomenii (Partea 1) e
**caduc** — nu se mai hostează webmail propriu.

## CRM — rămâne TODO, neatins de decizia de mai sus
CRM open-source: **Twenty**, **EspoCRM**, sau **Odoo CRM** (self-host Docker).
De ales după nevoi (pipeline vânzări B2B, sync clienți din Medusa) — discuție separată.

## Notă din `ramas.md` (sesiunea 2026-09-10, notată 2026-09-11)
Item 1 din `ramas.md` reconfirmă acest task ca principal pentru „email panel + trimitere
automată pe domeniul propriu" (transacțional + inbox). Adaugă la scope-ul de discuție:
- **DNS obligatoriu** înainte de orice trimitere: SPF, DKIM, DMARC (+ PTR dacă self-host) —
  altfel ajung în spam.
- Adresă `from` dedicată (`no-reply@` / `comenzi@`) + `reply-to` real.
- Modulul `backend/src/modules/smtp-notifications` există deja (config SMTP generic din
  `.env`, folosit de task 09 — email confirmare comandă, de verificat live).
Legătură: memoriile `selfhosting_pivot`, `checkout_email_awb_task`, `nginx_reverse_proxy`.
