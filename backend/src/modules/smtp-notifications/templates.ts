import type { EmailContactInfo } from "../../lib/email-contact-info";

type TemplateRenderer = (data: Record<string, unknown>) => {
  subject: string;
  html: string;
};

// Escape HTML pentru orice valoare interpolată în template-urile de email
// (securitate §6.5 / Faza 3.6). Câmpuri precum adresa de livrare a clientului,
// numele produsului sau datele curierului ajung altfel neescapate în HTML.
const esc = (v: unknown): string =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// URL sigur pentru atribut `href`: doar http/https, altfel string gol.
const safeUrl = (v: unknown): string => {
  const s = String(v ?? "").trim();
  return /^https?:\/\//i.test(s) ? esc(s) : "";
};

// Paleta "Vitrina" a storefront-ului (storefront/tailwind.config.js) -
// aceleași tokenuri street-*/lamp-*/brass folosite pe site.
const COLORS = {
  streetBg: "#1c2530",
  streetInk: "#eae3d3",
  lampBg: "#f6efe1",
  lampSurface: "#fffdf7",
  lampInk: "#241f1a",
  lampMuted: "#6b6156",
  lampLine: "#e3d8c4",
  brass: "#b6893f",
  brassDeep: "#8a6222",
};

const button = (href: string, label: string) => `
  <table role="presentation" cellpadding="0" cellspacing="0" style="margin:20px 0;">
    <tr><td style="background:${COLORS.brass};border-radius:4px;">
      <a href="${href}" style="display:inline-block;padding:12px 24px;color:#ffffff;text-decoration:none;font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:bold;">${esc(
        label
      )}</a>
    </td></tr>
  </table>`;

const footerContact = (contact?: EmailContactInfo | null) => {
  if (!contact) return "";
  const lines = [
    contact.address ? esc(contact.address) : "",
    [contact.phone ? esc(contact.phone) : "", contact.email ? esc(contact.email) : ""]
      .filter(Boolean)
      .join(" &middot; "),
  ].filter(Boolean);
  if (!lines.length) return "";
  return `<p style="margin:0 0 8px;">${lines.join("<br/>")}</p>`;
};

const wrapper = (
  title: string,
  body: string,
  contact?: EmailContactInfo | null
) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLORS.lampBg};padding:32px 16px;">
  <tr><td align="center">
    <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="width:100%;max-width:480px;background:${COLORS.lampSurface};border:1px solid ${COLORS.lampLine};border-radius:8px;overflow:hidden;">
      <tr><td style="background:${COLORS.streetBg};padding:20px 28px;">
        <span style="font-family:Georgia,'Times New Roman',serif;font-size:20px;color:${COLORS.streetInk};letter-spacing:0.3px;">Lumea Oglinzilor</span>
      </td></tr>
      <tr><td style="padding:28px;font-family:Arial,Helvetica,sans-serif;color:${COLORS.lampInk};font-size:14px;line-height:1.55;">
        <h1 style="margin:0 0 16px;font-family:Georgia,'Times New Roman',serif;font-size:21px;font-weight:normal;color:${COLORS.lampInk};">${esc(
          title
        )}</h1>
        ${body}
      </td></tr>
      <tr><td style="background:${COLORS.lampBg};padding:20px 28px;border-top:1px solid ${COLORS.lampLine};font-family:Arial,Helvetica,sans-serif;font-size:12px;color:${COLORS.lampMuted};line-height:1.6;">
        ${footerContact(contact)}
        <p style="margin:0;">Dacă nu ai solicitat acest email, îl poți ignora.</p>
      </td></tr>
    </table>
  </td></tr>
</table>
`;

const itemsTable = (
  items: Array<Record<string, unknown>>,
  totals: Array<Record<string, unknown>>
) => {
  const rows = items
    .map(
      (it) =>
        `<tr>
           <td style="padding:8px 0;border-bottom:1px solid ${COLORS.lampLine};">${esc(it.name)}</td>
           <td style="padding:8px 0;border-bottom:1px solid ${COLORS.lampLine};text-align:center;">${esc(it.qty)}</td>
           <td style="padding:8px 0;border-bottom:1px solid ${COLORS.lampLine};text-align:right;">${esc(it.total)}</td>
         </tr>`
    )
    .join("");

  const totalRows = totals
    .map(
      (t) =>
        `<tr>
           <td style="padding:3px 0;${t.strong ? "font-weight:bold;" : ""}">${esc(t.label)}</td>
           <td style="padding:3px 0;text-align:right;${t.strong ? "font-weight:bold;" : ""}">${esc(t.value)}</td>
         </tr>`
    )
    .join("");

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px;">
      <thead>
        <tr>
          <th style="text-align:left;border-bottom:2px solid ${COLORS.lampInk};padding:6px 0;">Produs</th>
          <th style="text-align:center;border-bottom:2px solid ${COLORS.lampInk};padding:6px 0;">Cant.</th>
          <th style="text-align:right;border-bottom:2px solid ${COLORS.lampInk};padding:6px 0;">Valoare</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;font-size:14px;">${totalRows}</table>`;
};

const templates: Record<string, TemplateRenderer> = {
  "verification-code": (data) => ({
    subject: "Codul tău de verificare",
    html: wrapper(
      "Confirmă adresa de email",
      `<p>Codul tău de verificare este:</p>
       <p style="font-size:32px;font-weight:bold;letter-spacing:8px;margin:24px 0;color:${COLORS.brassDeep};">${esc(data.code)}</p>
       <p>Codul expiră în 10 minute.</p>`,
      data.contact_info as EmailContactInfo | null
    ),
  }),
  "account-deleted": (data) => ({
    subject: "Contul tău a fost șters",
    html: wrapper(
      "Contul a fost șters",
      `<p>Confirmăm că ți-ai șters contul din platforma noastră.</p>
       <p>Datele tale personale (nume, telefon, adrese) au fost anonimizate.
       Comenzile plasate rămân păstrate, în formă anonimizată, conform
       obligațiilor legale de evidență contabilă.</p>`,
      data.contact_info as EmailContactInfo | null
    ),
  }),
  "order-delivered": (data) => ({
    subject: "Comanda ta a fost livrată",
    html: wrapper(
      "Comanda a fost livrată",
      `<p>Comanda ta${
        data.display_id ? ` <strong>#${esc(data.display_id)}</strong>` : ""
      } a fost livrată.</p>
       <p>Îți mulțumim pentru comandă!</p>`,
      data.contact_info as EmailContactInfo | null
    ),
  }),
  "order-confirmation": (data) => {
    const items = (data.items as Array<Record<string, unknown>>) ?? [];
    const totals = (data.totals as Array<Record<string, unknown>>) ?? [];
    const addressLines = (data.address_lines as string[]) ?? [];

    return {
      subject: `Confirmare comandă${
        data.display_id ? ` #${data.display_id}` : ""
      }`,
      html: wrapper(
        "Îți mulțumim pentru comandă!",
        `<p>Am înregistrat comanda ta${
          data.display_id ? ` <strong>#${esc(data.display_id)}</strong>` : ""
        }.${
          data.invoice_number
            ? ` Factura <strong>${esc(data.invoice_number)}</strong> este atașată acestui email în format PDF.`
            : ""
        }</p>
         ${itemsTable(items, totals)}
         ${
           addressLines.length
             ? `<p style="margin-top:16px;"><strong>Adresă de livrare</strong><br/>${addressLines
                 .map((l) => esc(l))
                 .join("<br/>")}</p>`
             : ""
         }
         ${
           data.payment_method_label
             ? `<p><strong>Modalitate de plată:</strong> ${esc(data.payment_method_label)}</p>`
             : ""
         }`,
        data.contact_info as EmailContactInfo | null
      ),
    };
  },
  "awb-created": (data) => {
    const awb = esc(data.awb);
    const courier = data.courier ? esc(data.courier) : "";
    const trackingUrl = safeUrl(data.tracking_url);
    const items = (data.items as Array<Record<string, unknown>>) ?? [];
    const totals = (data.totals as Array<Record<string, unknown>>) ?? [];

    return {
      subject: `Comanda${
        data.display_id ? ` #${data.display_id}` : ""
      } a fost preluată pentru livrare`,
      html: wrapper(
        "Comanda dvs. este pe drum!",
        `<p>Comanda dvs.${
          data.display_id ? ` <strong>#${esc(data.display_id)}</strong>` : ""
        } a fost preluată de curier${courier ? ` (<strong>${courier}</strong>)` : ""}.${
          data.invoice_number
            ? ` Factura <strong>${esc(data.invoice_number)}</strong> este atașată acestui email în format PDF.`
            : ""
        }</p>
         <p style="font-size:16px;margin:16px 0;">Număr AWB: <strong>${awb}</strong></p>
         ${
           trackingUrl
             ? button(trackingUrl, "Urmărește coletul")
             : `<p>Puteți urmări coletul folosind numărul AWB pe site-ul curierului.</p>`
         }
         ${items.length ? itemsTable(items, totals) : ""}
         <p>Vă mulțumim pentru comandă!</p>`,
        data.contact_info as EmailContactInfo | null
      ),
    };
  },
  "reset-password": (data) => {
    const url = safeUrl(data.reset_url);
    return {
      subject: "Resetare parolă",
      html: wrapper(
        "Resetează-ți parola",
        `<p>Am primit o cerere de resetare a parolei contului tău.</p>
       ${
         url
           ? `${button(url, "Resetează parola")}
       <p>Linkul expiră în 15 minute. Dacă butonul nu funcționează, copiază acest link în browser:</p>
       <p style="word-break:break-all;font-size:12px;color:${COLORS.lampMuted};">${url}</p>`
           : `<p>Linkul de resetare este invalid. Solicită unul nou din pagina de autentificare.</p>`
       }`,
        data.contact_info as EmailContactInfo | null
      ),
    };
  },
};

export function renderTemplate(
  template: string,
  data: Record<string, unknown>
) {
  const renderer = templates[template];

  if (!renderer) {
    throw new Error(`Unknown email template: ${template}`);
  }

  return renderer(data);
}
