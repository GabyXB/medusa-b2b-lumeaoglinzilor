import { ExecArgs } from "@medusajs/framework/types";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { upsertLegalPageWorkflow } from "../workflows/legal-page";

/**
 * tasks/05 — creates the "terms", "gdpr" and "cookies" legal pages with a
 * Romanian + English DRAFT (Markdown). Placeholder legal text — must be
 * reviewed and completed by the store owner / a lawyer before go-live.
 *
 * Idempotent: re-running UPDATES the existing rows to the drafts below, so do
 * NOT re-run this after the real text has been entered in Admin — it would
 * overwrite it. Run once, then edit from Admin › Setări › Pagini legale.
 *
 *   pnpm medusa exec ./src/scripts/seed-legal-pages.ts
 */

const TERMS_RO = `# Termeni și Condiții

_Ultima actualizare: [ZZ.LL.AAAA]_

## 1. Informații despre vânzător

Acest site este operat de **[Denumire societate] S.R.L.**, cu sediul în
[adresă completă], înregistrată la Registrul Comerțului sub nr.
[J00/0000/0000], CUI [RO00000000], e-mail [contact@exemplu.ro],
telefon [+40 000 000 000] (denumit în continuare „Vânzătorul").

## 2. Obiect

Prezentul document stabilește condițiile în care orice persoană
(„Clientul") poate naviga, plasa comenzi și achiziționa produse prin
intermediul acestui magazin online. Plasarea unei comenzi presupune
acceptarea integrală a acestor Termeni și Condiții.

## 3. Prețuri și disponibilitate

Prețurile afișate includ TVA, în lei (RON), și nu includ costul de
livrare, care este afișat separat înainte de finalizarea comenzii.
Vânzătorul își rezervă dreptul de a modifica prețurile și de a corecta
eventuale erori de afișare, cu informarea Clientului înainte de livrare.

## 4. Plasarea și confirmarea comenzii

Contractul de vânzare se consideră încheiat în momentul în care Clientul
primește confirmarea comenzii prin e-mail. Vânzătorul poate refuza o
comandă în caz de stoc epuizat, date de facturare incorecte sau suspiciune
de fraudă, cu returnarea integrală a sumelor eventual încasate.

## 5. Livrare

Livrarea se efectuează prin curier, pe teritoriul României, în termenul
estimativ comunicat la finalizarea comenzii. Riscul pierderii sau
deteriorării produselor trece la Client în momentul recepției.

## 6. Dreptul de retragere

Clientul persoană fizică (consumator) are dreptul de a se retrage din
contract în termen de **14 zile calendaristice** de la primirea
produselor, fără penalități și fără invocarea unui motiv, conform OUG
34/2014. Costul returului este suportat de Client, cu excepția produselor
livrate greșit sau defecte. Retragerea se notifică la [contact@exemplu.ro].

Excepții (produse care nu pot fi returnate): produse sigilate desigilate
din motive de igienă, produse personalizate, produse perisabile — conform
art. 16 din OUG 34/2014.

## 7. Garanții

Produsele beneficiază de garanție legală de conformitate de 2 ani pentru
consumatori. Reclamațiile privind conformitatea se transmit la
[contact@exemplu.ro], însoțite de dovada achiziției.

## 8. Răspundere

Vânzătorul nu răspunde pentru prejudicii indirecte rezultate din
utilizarea sau imposibilitatea utilizării produselor, în limitele permise
de lege.

## 9. Prelucrarea datelor cu caracter personal

Datele personale sunt prelucrate conform [Politicii de confidențialitate](/privacy-policy).

## 10. Soluționarea litigiilor

Eventualele litigii se soluționează pe cale amiabilă. În caz contrar,
sunt competente instanțele de la sediul Vânzătorului. Consumatorii pot
apela la platforma SOL (ec.europa.eu/consumers/odr) sau la ANPC
(anpc.ro).

## 11. Modificarea Termenilor

Vânzătorul poate actualiza acest document. Versiunea aplicabilă unei
comenzi este cea publicată la data plasării comenzii.
`;

const TERMS_EN = `# Terms and Conditions

_Last updated: [DD.MM.YYYY]_

## 1. Seller information

This website is operated by **[Company name] S.R.L.**, registered office at
[full address], Trade Register no. [J00/0000/0000], VAT ID [RO00000000],
e-mail [contact@example.com], phone [+40 000 000 000] (the "Seller").

## 2. Purpose

This document sets out the conditions under which any person (the
"Customer") may browse, place orders and purchase products through this
online store. Placing an order implies full acceptance of these Terms.

## 3. Prices and availability

Displayed prices include VAT, in Romanian lei (RON), and exclude the
shipping cost, which is shown separately before checkout. The Seller may
change prices and correct display errors, informing the Customer before
delivery.

## 4. Orders and confirmation

The sale contract is concluded when the Customer receives the order
confirmation by e-mail. The Seller may decline an order in case of
out-of-stock items, incorrect billing data or suspected fraud, refunding
any amounts already collected.

## 5. Delivery

Delivery is made by courier within Romania, within the estimated term
communicated at checkout. Risk of loss or damage passes to the Customer on
receipt.

## 6. Right of withdrawal

A Customer who is a consumer (natural person) may withdraw from the
contract within **14 calendar days** of receiving the products, without
penalty and without giving a reason, under Romanian GEO 34/2014. Return
shipping costs are borne by the Customer, except for wrongly delivered or
defective products. Notify withdrawal at [contact@example.com].

## 7. Warranties

Products carry the 2-year legal conformity warranty for consumers. Send
conformity claims to [contact@example.com] with proof of purchase.

## 8. Liability

The Seller is not liable for indirect damage arising from the use or
inability to use the products, to the extent permitted by law.

## 9. Personal data

Personal data is processed in accordance with the
[Privacy Policy](/privacy-policy).

## 10. Disputes

Disputes are settled amicably where possible; otherwise the courts at the
Seller's registered office have jurisdiction. Consumers may use the EU ODR
platform (ec.europa.eu/consumers/odr).

## 11. Changes

The Seller may update this document. The version applicable to an order is
the one published when the order was placed.
`;

const GDPR_RO = `# Politica de confidențialitate (GDPR)

_Ultima actualizare: [ZZ.LL.AAAA]_

## 1. Operatorul de date

**[Denumire societate] S.R.L.**, [adresă], CUI [RO00000000],
e-mail [gdpr@exemplu.ro]. Pentru orice întrebare privind datele tale
personale ne poți contacta la această adresă.

## 2. Ce date prelucrăm

- **Date de identificare și contact:** nume, prenume, e-mail, telefon.
- **Date de livrare și facturare:** adresă, localitate, județ, cod poștal;
  pentru persoane juridice: denumire, CUI, nr. registrul comerțului.
- **Date despre comenzi:** produse comandate, valoare, istoric.
- **Date tehnice:** adresă IP, tip de dispozitiv și browser, cookie-uri.

## 3. Scopurile și temeiurile prelucrării

- **Procesarea și livrarea comenzilor** — executarea contractului (art. 6(1)(b) GDPR).
- **Facturare și obligații contabile/fiscale** — obligație legală (art. 6(1)(c) GDPR).
- **Suport clienți și gestionarea retururilor** — executarea contractului / interes legitim.
- **Comunicări de marketing (newsletter)** — consimțământ (art. 6(1)(a) GDPR).
- **Prevenirea fraudei și securitatea site-ului** — interes legitim (art. 6(1)(f) GDPR).

## 4. Destinatarii datelor

Datele pot fi transmise către: firme de curierat, procesatori de plăți,
furnizorul de servicii de facturare / e-Factura (ANAF), furnizori de
găzduire și servicii IT, contabilul societății. Toți partenerii
prelucrează datele pe baza unor contracte care asigură protecția lor.

## 5. Transferuri în afara UE/SEE

Nu transferăm date în afara Spațiului Economic European. Dacă acest lucru
devine necesar, se va face doar cu garanțiile prevăzute de GDPR.

## 6. Perioada de stocare

- Date legate de comenzi și facturi: 10 ani (obligație fiscală).
- Cont de client: până la ștergerea contului, apoi 30 de zile.
- Date de marketing: până la retragerea consimțământului.

## 7. Drepturile tale

Ai dreptul de acces, rectificare, ștergere („dreptul de a fi uitat"),
restricționare, portabilitate, opoziție și dreptul de a nu fi supus unei
decizii automate. Îți poți retrage oricând consimțământul pentru
marketing. Pentru exercitarea acestor drepturi scrie la [gdpr@exemplu.ro];
răspundem în cel mult 30 de zile.

Ai de asemenea dreptul de a depune o plângere la **Autoritatea Națională
de Supraveghere a Prelucrării Datelor cu Caracter Personal (ANSPDCP)**,
B-dul G-ral. Gheorghe Magheru 28-30, București, e-mail
anspdcp@dataprotection.ro.

## 8. Cookie-uri

Folosim cookie-uri strict necesare pentru funcționarea site-ului (coș,
sesiune, preferință de limbă) și, cu acordul tău, cookie-uri de
marketing. Poți gestiona preferințele din setările browserului.

## 9. Securitate

Aplicăm măsuri tehnice și organizatorice adecvate (conexiuni criptate,
acces restricționat, backup) pentru protejarea datelor împotriva
accesului neautorizat, pierderii sau distrugerii.

## 10. Modificări

Vom actualiza această politică ori de câte ori este necesar și vom afișa
data ultimei revizuiri în partea de sus a paginii.
`;

const GDPR_EN = `# Privacy Policy (GDPR)

_Last updated: [DD.MM.YYYY]_

## 1. Data controller

**[Company name] S.R.L.**, [address], VAT ID [RO00000000],
e-mail [gdpr@example.com]. Contact us at this address for any question
about your personal data.

## 2. Data we process

- **Identification and contact data:** first name, last name, e-mail, phone.
- **Delivery and billing data:** address, city, county, postal code; for
  companies: name, VAT ID, trade register number.
- **Order data:** ordered products, value, history.
- **Technical data:** IP address, device and browser type, cookies.

## 3. Purposes and legal bases

- **Processing and delivering orders** — performance of the contract (Art. 6(1)(b)).
- **Invoicing and accounting/tax obligations** — legal obligation (Art. 6(1)(c)).
- **Customer support and returns** — performance of the contract / legitimate interest.
- **Marketing communications (newsletter)** — consent (Art. 6(1)(a)).
- **Fraud prevention and site security** — legitimate interest (Art. 6(1)(f)).

## 4. Recipients

Data may be shared with: courier companies, payment processors, the
invoicing / e-Invoice (ANAF) service provider, hosting and IT providers,
the company's accountant. All partners process data under contracts that
ensure its protection.

## 5. Transfers outside the EU/EEA

We do not transfer data outside the European Economic Area. If this
becomes necessary, it will be done only with the safeguards required by
the GDPR.

## 6. Retention

- Order and invoice data: 10 years (tax obligation).
- Customer account: until account deletion, then 30 days.
- Marketing data: until consent is withdrawn.

## 7. Your rights

You have the right of access, rectification, erasure ("right to be
forgotten"), restriction, portability, objection, and the right not to be
subject to automated decision-making. You may withdraw marketing consent
at any time. To exercise these rights, write to [gdpr@example.com]; we
reply within 30 days.

You also have the right to lodge a complaint with the Romanian Data
Protection Authority (ANSPDCP), B-dul G-ral. Gheorghe Magheru 28-30,
Bucharest, e-mail anspdcp@dataprotection.ro.

## 8. Cookies

We use strictly necessary cookies for the site to work (cart, session,
language preference) and, with your consent, marketing cookies.
You can manage preferences in your browser settings.

## 9. Security

We apply appropriate technical and organisational measures (encrypted
connections, restricted access, backups) to protect data against
unauthorised access, loss or destruction.

## 10. Changes

We will update this policy whenever necessary and show the last revision
date at the top of the page.
`;

const COOKIES_RO = `# Politică de cookie-uri

_Ultima actualizare: [ZZ.LL.AAAA]_

> **[DE REVIZUIT DE UN JURIST]** — acest text este un draft structurat, nu o
> variantă finală. Completează datele societății și lista reală de cookie-uri
> înainte de publicare.

## 1. Ce sunt cookie-urile

Cookie-urile sunt fișiere text mici stocate pe dispozitivul tău de către site-ul
pe care îl vizitezi. Sunt folosite pe scară largă pentru a face site-urile să
funcționeze, pentru a reține preferințe și pentru a colecta informații despre
utilizare.

## 2. Cum folosim cookie-urile

Folosim cookie-uri și tehnologii similare (localStorage) grupate în două
categorii. Consimțământul tău este cerut înainte de a activa categoria
opțională și poate fi retras oricând din pagina **[Setări cookie-uri](/cookie-settings)**.

### 2.1 Strict necesare (mereu active)

Indispensabile pentru funcționarea site-ului. Nu pot fi dezactivate.

| Cookie | Scop | Durată |
|---|---|---|
| \`_medusa_cart_id\` | Reține coșul de cumpărături între pagini | Sesiune / până la finalizarea comenzii |
| \`_medusa_jwt\` | Menține sesiunea de autentificare a contului | 7 zile |
| \`NEXT_LOCALE\` | Reține limba aleasă (RO/EN) | 12 luni |
| \`mo_cookie_consent\` | Reține alegerea ta privind cookie-urile | 12 luni |

### 2.2 Marketing (opțional)

Folosite pentru măsurarea campaniilor și remarketing. **Momentan nu rulează
niciun script de marketing pe site.** Secțiunea rămâne pentru viitor.

## 3. Cookie-uri de la terți

Anumite pagini pot încărca servicii ale unor terți care își pot seta propriile
cookie-uri (de ex. procesatorul de plăți la checkout). Aceste cookie-uri sunt
guvernate de politicile furnizorilor respectivi.

## 4. Cum îți gestionezi preferințele

- Din pagina **[Setări cookie-uri](/cookie-settings)** a acestui site.
- Din setările browserului poți bloca sau șterge cookie-urile deja stocate.
  Reține că blocarea cookie-urilor strict necesare poate afecta funcționarea
  site-ului.

## 5. Modificări

Vom actualiza această politică ori de câte ori se schimbă cookie-urile folosite
și vom afișa data ultimei revizuiri în partea de sus a paginii.

## 6. Contact

Pentru întrebări privind această politică: [contact@exemplu.ro].
`;

const COOKIES_EN = `# Cookie Policy

_Last updated: [DD.MM.YYYY]_

> **[TO BE REVIEWED BY A LAWYER]** — this is a structured draft, not a final
> version. Fill in the company details and the real cookie list before
> publishing.

## 1. What cookies are

Cookies are small text files stored on your device by the website you visit.
They are widely used to make websites work, to remember preferences and to
collect information about usage.

## 2. How we use cookies

We use cookies and similar technologies (localStorage) grouped into two
categories. Your consent is requested before enabling the optional category
and can be withdrawn at any time from the **[Cookie settings](/cookie-settings)**
page.

### 2.1 Strictly necessary (always active)

Essential for the site to work. Cannot be disabled.

| Cookie | Purpose | Duration |
|---|---|---|
| \`_medusa_cart_id\` | Keeps the shopping cart across pages | Session / until checkout |
| \`_medusa_jwt\` | Keeps the account sign-in session | 7 days |
| \`NEXT_LOCALE\` | Remembers the chosen language (RO/EN) | 12 months |
| \`mo_cookie_consent\` | Remembers your cookie choice | 12 months |

### 2.2 Marketing (optional)

Used for campaign measurement and remarketing. **No marketing script currently
runs on the site.** The section is kept for the future.

## 3. Third-party cookies

Some pages may load third-party services that can set their own cookies (e.g.
the payment processor at checkout). Those cookies are governed by the respective
providers' policies.

## 4. Managing your preferences

- From this site's **[Cookie settings](/cookie-settings)** page.
- From your browser settings you can block or delete cookies already stored.
  Note that blocking strictly necessary cookies may break the site.

## 5. Changes

We will update this policy whenever the cookies we use change and show the last
revision date at the top of the page.

## 6. Contact

For questions about this policy: [contact@example.com].
`;

export default async function seedLegalPages({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);

  const pages = [
    {
      handle: "terms",
      title_ro: "Termeni și Condiții",
      title_en: "Terms and Conditions",
      content_ro: TERMS_RO,
      content_en: TERMS_EN,
      is_published: true,
    },
    {
      handle: "gdpr",
      title_ro: "Politica de confidențialitate",
      title_en: "Privacy Policy",
      content_ro: GDPR_RO,
      content_en: GDPR_EN,
      is_published: true,
    },
    {
      handle: "cookies",
      title_ro: "Politică de cookie-uri",
      title_en: "Cookie Policy",
      content_ro: COOKIES_RO,
      content_en: COOKIES_EN,
      is_published: true,
    },
  ];

  for (const page of pages) {
    await upsertLegalPageWorkflow(container).run({ input: page });
    logger.info(`Legal page "${page.handle}" seeded/updated.`);
  }

  logger.info(
    "Done. Edit the real text from Admin › Setări › Pagini legale — do NOT re-run this script afterwards (it overwrites)."
  );
}
