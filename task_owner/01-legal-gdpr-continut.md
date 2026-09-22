# Task owner 01 — Conținut legal & GDPR real

Sursă: `planificare_2.md` Bloc B (Faza 4). **Blocant GO** — nu se lansează pe
domeniu fără astea, e obligație legală, nu opțiune tehnică.

## Ce e deja gata (cod, nu mai atingi)

Modulul `legal-page`, API-urile, editorul din Admin (Markdown RO/EN + toggle
publicare), cele 3 pagini seed (`terms`/`gdpr`/`cookies`), rutele storefront,
banner cookie + `/cookie-settings`, checkbox obligatoriu în checkout + register,
5 linkuri în footer — toate ✅ verificate 2026-09-10.

## 1. Conținut real în cele 3 pagini legale

Din Admin → „Pagini legale", editezi fiecare din cele 3 pagini (`terms`,
`gdpr`, `cookies`) și înlocuiești tot ce e placeholder:

- `[Denumire societate] S.R.L.`, `[RO00000000]` (CUI), `[ZZ.LL.AAAA]` (dată).
- Pagina **`cookies` conține `> [DE REVIZUIT DE UN JURIST]` care se vede
  public momentan** — asta trebuie eliminat/înlocuit cel mai devreme, e vizibil
  oricui vizitează pagina chiar acum dacă publici site-ul așa cum e.

## 2. Câmpuri `[DE COMPLETAT]` din draft-urile Claude

Trei fișiere draft, deja scrise de Claude ca punct de plecare — tu completezi
datele reale, ideal cu un jurist care să valideze textul final:

- **`securitate/11-registru-prelucrari-gdpr.md`** (art. 30 GDPR — registrul
  prelucrărilor): denumire societate, CUI, contact DPO (dacă ai unul sau cine
  răspunde de GDPR), destinatarii reali ai datelor, perioadele de retenție.
- **`securitate/12-notificare-bresa-anspdcp.md`** (art. 33–34 — ce faci dacă
  ai o breșă de date): contacte interne (cine sună pe cine), contact ANSPDCP,
  contact PSP/bancă. **Salvează o copie offline** — dacă ai o breșă, e posibil
  să nu ai acces la sistemele online exact atunci.
- **`securitate/13-sub-imputerniciti.md`** (art. 28 — cine mai vede datele
  clienților tăi): nume reale ale furnizorilor — SMTP-ul folosit, Colete
  Online, Cloudflare, procesatorul de plăți, Google (dacă folosești auth
  Google), hosting-ul, contabilul. Pentru fiecare, ideal semnezi un DPA
  (Data Processing Agreement) — multe firme mari (Cloudflare, Google) au
  unul standard disponibil online, doar îl accepți/semnezi.

## De ce nu poate face Claude asta

Sunt date reale despre firmă (CUI, denumire, contacte, furnizori cu care ai
relație contractuală) și decizii juridice pe care nu le pot inventa sau ghici
— draft-urile din `securitate/` sunt scheletul, tu pui conținutul.
