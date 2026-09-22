> Parte din planul de securitate. Index complet: `securitate/README.md`.
> Arhiva monolitică originală: `old_SECURITATE.md`.

# SECURITATE — plan de verificare și hardening

> Livrabil pentru `tasks/07-plan-securitate.md`. Document de **cercetare + plan**, fără
> modificări de cod în această fază. Fiecare punct are: **stare curentă**, **risc**,
> **recomandare**, **efort**.
>
> Context deployment: self-hosting pe un **PC Windows** (nu Railway), Postgres + Redis local
> (Docker `medusa-redis`), stocare locală/S3. Procesor de plată viitor: **PayU** (posibil), sau
> Stripe / Netopia / EuPlătesc — planul e scris să acopere oricare.
>
> Obiectiv declarat: securitate „paranoică" — se listează **tot** ce e implementabil, chiar
> dacă unele măsuri sunt opționale pentru un magazin mic. Fiecare are o prioritate:
> **P0** = înainte de go-live, **P1** = prima lună, **P2** = hardening avansat / continuu.

---


---

## 0. Model de amenințare (threat model)

### Ce protejăm (active)
| Activ | Sensibilitate | Unde stă |
|---|---|---|
| Date clienți B2B (nume, email, telefon, adrese, CUI/CIF firmă) | PII / GDPR | Postgres |
| Parole clienți & admini | Critic (hash scrypt) | Postgres (`provider_identity.provider_metadata`) |
| Comenzi, facturi PDF, AWB-uri | PII + financiar | Postgres + disc (`facturi/`, uploads) |
| Sesiuni / JWT / cookie secrets | Critic | `.env`, memoria proceselor |
| Chei API furnizori (SMTP, Colete Online, PayU, S3) | Critic | `.env` |
| Date card | **Niciodată pe serverul nostru** (vezi §7) | doar la PSP |
| Baza de date întreagă (dump) | Critic | disc PC Windows + backupuri |

### Cine ne atacă (actori)
- **Boți automați** — scanează internetul, testează CVE-uri cunoscute, credential stuffing, brute-force login, spam formulare. *Cel mai probabil, zilnic.*
- **Atacatori oportuniști** — găsesc o rută nevalidată, un IDOR, un `.env` expus, o dependență vulnerabilă.
- **Fraudă la plată** — carduri furate, teste de carduri (card testing) pe endpoint-ul de checkout.
- **Insider / dispozitiv compromis** — laptop admin infectat, RDP expus, phishing pe contul de email.
- **Ransomware** — criptează discul PC-ului Windows, inclusiv backupurile dacă sunt pe același disc.
- **DoS** — cineva supraîncarcă un singur PC (resurse limitate).

### Suprafețe de atac
1. Storefront Next.js (public, `:8000` / prin reverse proxy)
2. Backend Medusa API + Admin (`:9000`) — `/store/*` public, `/admin/*` + `/app` privat
3. Endpoint-uri custom (`src/api/**`) — validare inegală (vezi §4, §6)
4. Webhook-uri PSP viitoare (`/webhooks/payu` etc.) — neautentificate prin natura lor
5. PC-ul Windows: OS, RDP, SMB, servicii, Docker, Postgres, Redis
6. Lanț de aprovizionare: `node_modules` (sute de pachete), imagini Docker
7. Conturi: email-ul firmei, DNS/registrar, Cloudflare, GitHub, PayU merchant panel

---

## 1. Principii de bază (se aplică peste tot)

| Principiu | Aplicare concretă în acest proiect |
|---|---|
| **Defense in depth** | Cloudflare → reverse proxy → app rate-limit → validare rută → ORM. Un strat picat ≠ breșă. |
| **Least privilege** | User Windows dedicat non-admin pentru procese; user Postgres fără `SUPERUSER`; token S3 read-only pentru proxy. |
| **Zero trust pe input** | Orice `req.body`, `req.query`, `req.params`, header, webhook = ostil până la validare cu schemă. |
| **Fail closed** | La eroare de autorizare → 403, niciodată „`next()` din greșeală" (vezi bug §5.3). |
| **Secrete în afara codului** | `.env` niciodată în git; rotație planificată; fără fallback-uri „supersecret". |
| **Minimizarea datelor** | Nu stocăm ce nu ne trebuie (mai ales date card — deloc). Retenție cu termen. |
| **Observabilitate** | Dacă nu e logat, nu s-a întâmplat. Loguri + alerte pe evenimente de securitate. |
| **Reversibilitate** | Fiecare schimbare are `ROLLBACK` (procesul deja folosit în repo). |
| **Presupune breșa** | Backup offline testat, plan de răspuns la incident scris înainte, nu în timpul. |

---

## 2. Clasificarea datelor & GDPR

| Aspect | Stare curentă | Risc | Recomandare | Efort | Prio |
|---|---|---|---|---|---|
| Inventar de date personale | Nedocumentat | Nu știi ce să protejezi / raportezi la breșă | Tabel „ce date, unde, cât timp, temei legal" (registrul prelucrărilor GDPR) | 0.5 zi | P0 |
| Pagini legale (Termeni, GDPR, Cookies) | Modul `legal-page` există (task 05) | Obligație legală RO/UE | Finalizează conținutul + link în footer + banner cookies | vezi task 05 | P0 |
| Retenție date | Nedefinită — totul păstrat la infinit | GDPR „limitarea stocării"; mai multe date = pagubă mai mare la breșă | Politică: comenzi/facturi păstrate 10 ani (lege contabilă RO), conturi inactive anonimizate după X, loguri 90 zile | 0.5 zi | P1 |
| Drepturi persoană vizată (acces, ștergere, portabilitate) | Manual | Termen legal 30 zile | Procedură scrisă + știi ce query-uri rulezi pentru export/ștergere | 0.5 zi | P1 |
| Notificare breșă (72h către ANSPDCP) | Fără plan | Amendă suplimentară pentru raportare tardivă | Template de notificare + listă contacte pregătită (vezi §16) | 0.25 zi | P0 |
| Sub-împuterniciți (PayU, SMTP, Colete Online, Cloudflare, hosting) | Nedocumentat | GDPR cere contract + listă | Listă DPA-uri + adaugă în politica de confidențialitate | 0.25 zi | P1 |
| Transfer date în afara UE | De verificat (SMTP? Cloudflare?) | Clauze contractuale standard necesare | Alege furnizori cu procesare în UE unde e posibil | — | P2 |

---
