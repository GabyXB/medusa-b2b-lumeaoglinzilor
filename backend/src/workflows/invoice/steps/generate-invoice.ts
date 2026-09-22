import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
} from "@medusajs/framework/utils";
import { INVOICE_MODULE } from "../../../modules/invoice";
import type InvoiceModuleService from "../../../modules/invoice/service";
import { renderInvoicePdf, type InvoicePdfData } from "../../../modules/invoice/pdf";
import {
  getInvoiceConfig,
  formatInvoiceNumber,
} from "../../../lib/invoice-config";

export type GenerateInvoiceInput = { order_id: string };

export type GenerateInvoiceResult = {
  invoice: Record<string, any>;
  pdf_base64: string;
  created: boolean;
};

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

type Compensation = {
  invoiceId: string;
  fileId: string;
  order_id: string;
} | null;

export const generateInvoiceStep = createStep(
  "generate-invoice",
  async ({ order_id }: GenerateInvoiceInput, { container }) => {
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const link = container.resolve(ContainerRegistrationKeys.LINK);
    const invoiceService =
      container.resolve<InvoiceModuleService>(INVOICE_MODULE);
    const fileModule = container.resolve(Modules.FILE);
    const orderModule = container.resolve(Modules.ORDER);

    // Idempotency: an invoice already exists for this order.
    const [existing] = await invoiceService.listInvoices({ order_id });
    if (existing) {
      let pdf_base64 = "";
      try {
        if (existing.pdf_url) {
          const res = await fetch(existing.pdf_url);
          if (res.ok) {
            pdf_base64 = Buffer.from(await res.arrayBuffer()).toString("base64");
          }
        }
      } catch (e: any) {
        logger.warn(
          `generate-invoice: could not re-fetch PDF for ${existing.formatted_number}: ${e?.message}`
        );
      }
      return new StepResponse<GenerateInvoiceResult, Compensation>(
        { invoice: existing, pdf_base64, created: false },
        null
      );
    }

    // `query.graph` does NOT reliably compute per-line order totals (item
    // subtotal/tax/total come back as 0). The Order Module service does: when
    // the `select` lists total fields it auto-adds the tax_lines/adjustments
    // relations and runs `formatOrder(..., { includeTotals: true })`.
    let order: any;
    try {
      order = await orderModule.retrieveOrder(order_id, {
        select: [
          "id",
          "display_id",
          "email",
          "currency_code",
          "metadata",
          "total",
          "subtotal",
          "tax_total",
          "item_total",
          "item_subtotal",
          "item_tax_total",
          "shipping_total",
          "shipping_subtotal",
          "shipping_tax_total",
        ],
        relations: [
          "items",
          "shipping_methods",
          "shipping_address",
          "billing_address",
        ],
      });
    } catch (e: any) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `generate-invoice: order ${order_id} not found (${e?.message})`
      );
    }

    // Company / customer names live in the customer module - reachable only
    // through the module link, i.e. via `query.graph`.
    let cust: any = {};
    try {
      const { data: [row] } = await query.graph({
        entity: "order",
        fields: [
          "customer.company_name",
          "customer.first_name",
          "customer.last_name",
        ],
        filters: { id: order_id },
      });
      cust = row?.customer ?? {};
    } catch (e: any) {
      logger.warn(
        `generate-invoice: could not load customer for ${order_id}: ${e?.message}`
      );
    }

    // B2B fiscal data (CUI / Reg. Com.) lives on the `company` module,
    // reachable only through the `order-company` link - NOT on the order
    // itself. Falls back to `order.metadata.customer_cui` for orders with no
    // linked company (e.g. individual accounts, or set manually).
    //
    // Defense in depth: `cart-created.ts`/`order-created.ts` now refuse to
    // create this link unless `metadata.company_id` matches the actual
    // customer's employee.company_id, but re-check membership here too, in
    // case an order-company link ever gets created some other way (e.g.
    // future admin tooling) - a mismatched link must never leak another
    // company's CUI/Reg. Com. onto this customer's invoice.
    let company: any = {};
    try {
      const { data: [row] } = await query.graph({
        entity: "order",
        fields: [
          "customer_id",
          "company.name",
          "company.vat_number",
          "company.registration_number",
          "company.employees.customer.id",
        ],
        filters: { id: order_id },
      });
      const linkedCompany = row?.company;
      const employeeIds = (linkedCompany?.employees ?? [])
        .map((e: any) => e?.customer?.id)
        .filter(Boolean);
      if (linkedCompany && employeeIds.includes(row?.customer_id)) {
        company = linkedCompany;
      } else if (linkedCompany) {
        logger.warn(
          `generate-invoice: order ${order_id} is linked to company ${linkedCompany.id} but its customer is not an employee of that company - ignoring linked company data`
        );
      }
    } catch (e: any) {
      logger.warn(
        `generate-invoice: could not load company for ${order_id}: ${e?.message}`
      );
    }

    const config = getInvoiceConfig();
    const issued_at = new Date();
    const year = issued_at.getFullYear();
    const seq = await invoiceService.allocateNumber(config.series, year);
    const formatted_number = formatInvoiceNumber(
      config.numberFormat,
      config.series,
      year,
      seq
    );

    const rate = config.vatRate;

    /**
     * Split one line's money into net / VAT / gross.
     *  - If Medusa carries real tax lines (`tax > 0` with a distinct net),
     *    trust them and derive the effective rate.
     *  - Otherwise treat the amount as VAT-inclusive at the configured rate
     *    (the shop currently has no tax configured in Medusa).
     */
    const splitLine = (opts: {
      gross?: number;
      net?: number;
      tax?: number;
    }) => {
      const grossIn = Number(opts.gross ?? opts.net ?? 0);
      const netIn = opts.net != null ? Number(opts.net) : undefined;
      const taxIn = opts.tax != null ? Number(opts.tax) : 0;

      if (taxIn > 0 && netIn != null && netIn > 0) {
        const net = round2(netIn);
        const vat = round2(taxIn);
        return {
          net,
          vat,
          gross: round2(net + vat),
          effRate: Math.round((vat / net) * 100),
        };
      }
      if (rate > 0 && config.pricesIncludeVat) {
        const gross = round2(grossIn);
        const net = round2(gross / (1 + rate / 100));
        return { net, vat: round2(gross - net), gross, effRate: rate };
      }
      const gross = round2(grossIn);
      return { net: gross, vat: 0, gross, effRate: 0 };
    };

    // Order Module `retrieveOrder` returns money fields as BigNumber instances
    // (not serialized), so unwrap `.numeric_` before doing arithmetic.
    const num = (v: any) => {
      if (v == null) return 0;
      const raw =
        typeof v === "object"
          ? v.numeric_ ?? (typeof v.valueOf === "function" ? v.valueOf() : v)
          : v;
      const n = Number(raw);
      return Number.isFinite(n) ? n : 0;
    };

    const itemLines = (order.items ?? []).map((it: any) => {
      const qty = num(it.quantity) || 1;
      let gross = num(it.total);
      if (gross <= 0) gross = num(it.unit_price) * qty; // safety fallback
      const s = splitLine({
        gross,
        net: num(it.subtotal) > 0 ? num(it.subtotal) : undefined,
        tax: num(it.tax_total),
      });
      return {
        description:
          [it.title, it.variant_title].filter(Boolean).join(" - ") ||
          it.product_title ||
          "Produs",
        quantity: qty,
        net_unit_price: qty ? round2(s.net / qty) : s.net,
        net_total: s.net,
        vat_rate: s.effRate,
        vat_amount: s.vat,
        gross_total: s.gross,
        // backward-compat aliases (email subscriber reads these)
        unit_price: qty ? round2(s.net / qty) : s.net,
        line_total: s.gross,
      };
    });

    const shippingLines = (order.shipping_methods ?? []).map((sm: any) => {
      let gross = num(sm.total);
      if (gross <= 0) gross = num(sm.amount);
      const s = splitLine({
        gross,
        net: num(sm.subtotal) > 0 ? num(sm.subtotal) : undefined,
        tax: num(sm.tax_total),
      });
      return {
        description: sm.name || "Transport",
        quantity: 1,
        net_unit_price: s.net,
        net_total: s.net,
        vat_rate: s.effRate,
        vat_amount: s.vat,
        gross_total: s.gross,
        unit_price: s.net,
        line_total: s.gross,
      };
    });

    const lines = [...itemLines, ...shippingLines];

    const subtotal = round2(lines.reduce((a, l) => a + l.net_total, 0));
    const vat_amount = round2(lines.reduce((a, l) => a + l.vat_amount, 0));
    const total = round2(lines.reduce((a, l) => a + l.gross_total, 0));
    const vat_rate =
      lines.find((l) => l.vat_rate > 0)?.vat_rate ?? (vat_amount > 0 ? rate : 0);

    const orderTotal = round2(num(order.total));
    if (orderTotal > 0 && Math.abs(orderTotal - total) > 0.02) {
      logger.warn(
        `generate-invoice: line sum ${total} != order.total ${orderTotal} for order ${order_id} (discount/rounding?)`
      );
    }

    const addr: any = order.billing_address ?? order.shipping_address ?? {};
    const customerName =
      company.name ||
      cust.company_name ||
      [cust.first_name, cust.last_name].filter(Boolean).join(" ") ||
      addr.company ||
      [addr.first_name, addr.last_name].filter(Boolean).join(" ") ||
      "Client";

    const customer: InvoicePdfData["customer"] = {
      name: customerName,
      email: order.email ?? undefined,
      cui:
        (company.vat_number as string) ||
        (order.metadata?.customer_cui as string) ||
        undefined,
      reg_com: (company.registration_number as string) || undefined,
      address_lines: [
        addr.company,
        [addr.address_1, addr.address_2].filter(Boolean).join(" "),
        [addr.postal_code, addr.city].filter(Boolean).join(" "),
        addr.province,
        addr.country_code ? String(addr.country_code).toUpperCase() : "",
        addr.phone ? `Tel: ${addr.phone}` : "",
      ].filter((l): l is string => Boolean(l && l.trim())),
    };

    const pdfData: InvoicePdfData = {
      formatted_number,
      issued_at,
      currency_code: order.currency_code ?? "ron",
      issuer: config.issuer,
      customer,
      lines,
      subtotal,
      vat_rate,
      vat_amount,
      total,
      payment_method_label: config.paymentMethodLabel,
    };

    const pdfBuffer = await renderInvoicePdf(pdfData);
    const pdf_base64 = pdfBuffer.toString("base64");

    const file = await fileModule.createFiles({
      filename: `${config.fileDir}/factura-${formatted_number}.pdf`,
      mimeType: "application/pdf",
      content: pdf_base64,
      access: "public",
    });

    const invoice = await invoiceService.createInvoices({
      order_id,
      display_id: order.display_id ?? null,
      series: config.series,
      number: seq,
      formatted_number,
      issued_at,
      currency_code: pdfData.currency_code,
      subtotal,
      vat_rate,
      vat_amount,
      total,
      payment_method_label: config.paymentMethodLabel,
      customer_name: customerName,
      customer_email: order.email ?? "",
      billing_snapshot: customer,
      issuer_snapshot: config.issuer,
      lines_snapshot: lines,
      pdf_file_id: file.id,
      pdf_url: file.url,
    } as any);

    try {
      await link.create({
        [INVOICE_MODULE]: { invoice_id: invoice.id },
        [Modules.ORDER]: { order_id },
      });
    } catch (e: any) {
      logger.warn(
        `generate-invoice: link invoice<->order failed (${e?.message}) - invoice row still created`
      );
    }

    logger.info(
      `generate-invoice: issued ${formatted_number} for order ${order_id}`
    );

    return new StepResponse<GenerateInvoiceResult, Compensation>(
      { invoice, pdf_base64, created: true },
      { invoiceId: invoice.id, fileId: file.id, order_id }
    );
  },
  async (compensation, { container }) => {
    if (!compensation) return;
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
    const link = container.resolve(ContainerRegistrationKeys.LINK);
    const invoiceService =
      container.resolve<InvoiceModuleService>(INVOICE_MODULE);
    const fileModule = container.resolve(Modules.FILE);

    await link
      .dismiss({
        [INVOICE_MODULE]: { invoice_id: compensation.invoiceId },
        [Modules.ORDER]: { order_id: compensation.order_id },
      })
      .catch(() => {});
    await invoiceService
      .deleteInvoices(compensation.invoiceId)
      .catch((e: any) =>
        logger.warn(`generate-invoice rollback: ${e?.message}`)
      );
    await fileModule.deleteFiles(compensation.fileId).catch(() => {});
  }
);
