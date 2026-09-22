import PDFDocument from "pdfkit";
import type { InvoiceIssuer } from "../../lib/invoice-config";
import { font as dejaVuSans } from "./assets/dejavu-sans";
import { font as dejaVuSansBold } from "./assets/dejavu-sans-bold";

export type InvoicePdfLine = {
  description: string;
  quantity: number;
  /** unit price WITHOUT VAT */
  net_unit_price: number;
  /** line value WITHOUT VAT */
  net_total: number;
  /** effective VAT rate for this line, % */
  vat_rate: number;
  /** VAT value for this line */
  vat_amount: number;
  /** line value WITH VAT */
  gross_total: number;
};

export type InvoicePdfData = {
  formatted_number: string;
  issued_at: Date;
  currency_code: string;
  issuer: InvoiceIssuer;
  customer: {
    name: string;
    email?: string;
    cui?: string;
    reg_com?: string;
    address_lines: string[];
  };
  lines: InvoicePdfLine[];
  subtotal: number;
  vat_rate: number;
  vat_amount: number;
  total: number;
  payment_method_label: string;
  notes?: string;
};

const REGULAR = "DejaVu";
const BOLD = "DejaVu-Bold";

const money = (value: number, currency: string) => {
  try {
    return new Intl.NumberFormat("ro-RO", {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency.toUpperCase()}`;
  }
};

const date = (d: Date) =>
  new Intl.DateTimeFormat("ro-RO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);

/**
 * Renders a Romanian-style invoice to a PDF Buffer. Pure: no container, no I/O
 * beyond building the document in memory. Swap this file (and
 * `InvoiceModuleService.allocateNumber`) to move to an external e-invoicing
 * provider without touching the workflow / subscriber / admin layers.
 */
export function renderInvoicePdf(data: InvoicePdfData): Promise<Buffer> {
  const doc = new PDFDocument({ size: "A4", margin: 50 });
  doc.registerFont(REGULAR, dejaVuSans);
  doc.registerFont(BOLD, dejaVuSansBold);
  doc.font(REGULAR).fontSize(10);

  const chunks: Buffer[] = [];
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  const { issuer, customer, currency_code: cur } = data;
  const left = doc.page.margins.left;
  const right = doc.page.width - doc.page.margins.right;
  const contentWidth = right - left;

  // Header
  doc.font(BOLD).fontSize(18).text("FACTURĂ", left, 50);
  doc
    .font(REGULAR)
    .fontSize(10)
    .text(`Seria / Nr.: ${data.formatted_number}`, { align: "left" })
    .text(`Data emiterii: ${date(data.issued_at)}`)
    .moveDown(1);

  // Issuer / customer columns
  const colY = doc.y;
  const colW = (contentWidth - 20) / 2;

  doc.font(BOLD).fontSize(11).text("Furnizor", left, colY);
  doc.font(REGULAR).fontSize(9);
  doc.text(issuer.name, { width: colW });
  doc.text(`CUI: ${issuer.cui}`);
  if (issuer.reg_com) doc.text(`Reg. Com.: ${issuer.reg_com}`);
  doc.text(issuer.address, { width: colW });
  if (issuer.iban) doc.text(`IBAN: ${issuer.iban}`);
  if (issuer.bank) doc.text(`Banca: ${issuer.bank}`);
  if (issuer.phone) doc.text(`Tel: ${issuer.phone}`);
  if (issuer.email) doc.text(`Email: ${issuer.email}`);
  const issuerBottom = doc.y;

  doc.font(BOLD).fontSize(11).text("Client", left + colW + 20, colY);
  doc.font(REGULAR).fontSize(9);
  doc.text(customer.name || "-", left + colW + 20, doc.y, { width: colW });
  if (customer.cui) doc.text(`CUI: ${customer.cui}`, { width: colW });
  if (customer.reg_com) doc.text(`Reg. Com.: ${customer.reg_com}`, { width: colW });
  for (const line of customer.address_lines) {
    if (line) doc.text(line, { width: colW });
  }
  if (customer.email) doc.text(customer.email, { width: colW });

  doc.y = Math.max(issuerBottom, doc.y) + 20;

  // Line-items table (Romanian invoice layout)
  const wIdx = 16;
  const wQty = 26;
  const wPU = 74;
  const wValNet = 74;
  const wVatPct = 30;
  const wValVat = 70;
  const cols = {
    idx: left,
    desc: left + wIdx + 4,
    qty: right - wQty - wPU - wValNet - wVatPct - wValVat,
    pu: right - wPU - wValNet - wVatPct - wValVat,
    valNet: right - wValNet - wVatPct - wValVat,
    vatPct: right - wVatPct - wValVat,
    valVat: right - wValVat,
  };
  const descWidth = cols.qty - cols.desc - 6;

  const drawRow = (
    cells: [string, string, string, string, string, string, string],
    opts: { bold?: boolean } = {}
  ) => {
    doc.font(opts.bold ? BOLD : REGULAR).fontSize(7.5);
    const y = doc.y;
    const spec: [string, number, number, "left" | "right"][] = [
      [cells[0], cols.idx, wIdx, "left"],
      [cells[1], cols.desc, descWidth, "left"],
      [cells[2], cols.qty, wQty, "right"],
      [cells[3], cols.pu, wPU, "right"],
      [cells[4], cols.valNet, wValNet, "right"],
      [cells[5], cols.vatPct, wVatPct, "right"],
      [cells[6], cols.valVat, wValVat, "right"],
    ];
    let rowH = 0;
    for (const [txt, , w] of spec) {
      rowH = Math.max(rowH, doc.heightOfString(txt, { width: w }));
    }
    for (const [txt, x, w, align] of spec) {
      doc.text(txt, x, y, { width: w, align });
    }
    doc.y = y + Math.max(rowH, 11) + 4;
  };

  drawRow(
    [
      "#",
      "Denumire produs / serviciu",
      "Cant.",
      "Preț unit. fără TVA",
      "Valoare fără TVA",
      "TVA %",
      "Valoare TVA",
    ],
    { bold: true }
  );
  doc
    .moveTo(left, doc.y - 2)
    .lineTo(right, doc.y - 2)
    .strokeColor("#cccccc")
    .stroke();
  doc.moveDown(0.3);

  data.lines.forEach((l, i) => {
    if (doc.y > doc.page.height - 160) doc.addPage();
    drawRow([
      String(i + 1),
      l.description,
      String(l.quantity),
      money(l.net_unit_price, cur),
      money(l.net_total, cur),
      `${l.vat_rate}%`,
      money(l.vat_amount, cur),
    ]);
  });

  doc
    .moveTo(left, doc.y)
    .lineTo(right, doc.y)
    .strokeColor("#cccccc")
    .stroke();
  doc.moveDown(0.5);

  // Totals
  const totalValW = 90;
  const totalValX = right - totalValW;
  const totalLabelX = cols.pu - 30;
  const totalRow = (label: string, value: string, bold = false) => {
    doc.font(bold ? BOLD : REGULAR).fontSize(bold ? 11 : 9);
    const y = doc.y;
    doc.text(label, totalLabelX, y, {
      width: totalValX - totalLabelX - 6,
      align: "right",
    });
    doc.text(value, totalValX, y, { width: totalValW, align: "right" });
    doc.moveDown(bold ? 0.4 : 0.3);
  };

  totalRow("Valoare fără TVA:", money(data.subtotal, cur));
  totalRow(`TVA (${data.vat_rate}%):`, money(data.vat_amount, cur));
  totalRow("TOTAL DE PLATĂ:", money(data.total, cur), true);

  doc.moveDown(1);
  doc
    .font(REGULAR)
    .fontSize(9)
    .text(`Modalitate de plată: ${data.payment_method_label}`, left, doc.y, {
      width: contentWidth,
    });
  if (data.notes) doc.moveDown(0.3).text(data.notes, { width: contentWidth });

  doc
    .moveDown(2)
    .fontSize(8)
    .fillColor("#777777")
    .text(
      "Document generat electronic. Vă mulțumim pentru comandă!",
      left,
      doc.y,
      { width: contentWidth, align: "center" }
    );

  doc.end();
  return done;
}
