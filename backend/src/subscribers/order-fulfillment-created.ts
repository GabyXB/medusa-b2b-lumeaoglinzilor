import { SubscriberArgs, type SubscriberConfig } from "@medusajs/framework";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import { generateInvoiceWorkflow } from "../workflows/invoice";
import { getEmailContactInfo } from "../lib/email-contact-info";

type Payload = {
  order_id: string;
  fulfillment_id: string;
  no_notification?: boolean;
};

const COLETE_ONLINE_PROVIDER_ID = "colete-online_colete-online";

const money = (value: number, currency: string) => {
  try {
    return new Intl.NumberFormat("ro-RO", {
      style: "currency",
      currency: (currency || "ron").toUpperCase(),
    }).format(value);
  } catch {
    return `${Number(value).toFixed(2)} ${(currency || "RON").toUpperCase()}`;
  }
};

/**
 * Email #2: when a Colete Online fulfillment is created for an order, send the
 * customer the AWB / tracking info. Idempotent via
 * `fulfillment.metadata.awb_email_sent_at`. Non-blocking.
 */
export default async function handleOrderFulfillmentCreated({
  event: { data },
  container,
}: SubscriberArgs<Payload>) {
  if (data.no_notification) return;

  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const notificationModuleService = container.resolve("notification");
  const fulfillmentModuleService = container.resolve(Modules.FULFILLMENT);

  const { data: [fulfillment] } = await query.graph({
    entity: "fulfillment",
    fields: [
      "id",
      "provider_id",
      "data",
      "metadata",
      "labels.tracking_number",
      "labels.tracking_url",
      "order.email",
      "order.display_id",
    ],
    filters: { id: data.fulfillment_id },
  });

  if (!fulfillment) return;
  if (fulfillment.provider_id !== COLETE_ONLINE_PROVIDER_ID) return;
  if (fulfillment.metadata?.awb_email_sent_at) return;

  const info = (fulfillment.data ?? {}) as Record<string, any>;
  const label = (fulfillment.labels ?? [])[0] as
    | { tracking_number?: string; tracking_url?: string }
    | undefined;

  const awb = info.awb || label?.tracking_number;
  if (!awb) {
    logger.warn(
      `order.fulfillment_created: no AWB on fulfillment ${data.fulfillment_id} yet - AWB email not sent.`
    );
    return;
  }

  const order = (fulfillment as any).order as
    | { email?: string; display_id?: string | number }
    | undefined;
  if (!order?.email) {
    logger.warn(
      `order.fulfillment_created: no customer email for order ${data.order_id} - AWB email not sent.`
    );
    return;
  }

  // Reușit deja o dată în order.placed - aici doar re-preia factura existentă
  // (idempotent: `generateInvoiceStep` nu regenerează dacă order_id are deja
  // o factură) ca să atașăm PDF-ul + lista de produse la emailul de AWB.
  let items: Array<{ name: string; qty: number; total: string }> = [];
  let totals: Array<{ label: string; value: string; strong?: boolean }> = [];
  let invoiceNumber = "";
  let attachments:
    | { content: string; filename: string; content_type: string }[]
    | undefined;

  try {
    const { result } = await generateInvoiceWorkflow(container).run({
      input: { order_id: data.order_id },
    });
    const invoice = result.invoice;
    const currency = invoice.currency_code as string;
    const lines = (invoice.lines_snapshot as Array<any>) ?? [];

    items = lines.map((l) => ({
      name: l.description,
      qty: l.quantity,
      total: money(Number(l.line_total ?? 0), currency),
    }));
    totals = [
      { label: "Valoare fără TVA", value: money(Number(invoice.subtotal ?? 0), currency) },
      {
        label: `TVA (${invoice.vat_rate ?? 0}%)`,
        value: money(Number(invoice.vat_amount ?? 0), currency),
      },
      { label: "Total", value: money(Number(invoice.total ?? 0), currency), strong: true },
    ];

    if (result.pdf_base64) {
      invoiceNumber = invoice.formatted_number;
      attachments = [
        {
          content: result.pdf_base64,
          filename: `factura-${invoice.formatted_number}.pdf`,
          content_type: "application/pdf",
        },
      ];
    }
  } catch (e: any) {
    logger.warn(
      `order.fulfillment_created: could not attach invoice to AWB email for order ${data.order_id}: ${e?.message}`
    );
  }

  try {
    const contact_info = await getEmailContactInfo(container);
    await notificationModuleService.createNotifications({
      to: order.email,
      channel: "email",
      template: "awb-created",
      idempotency_key: `awb-created-${data.fulfillment_id}`,
      data: {
        display_id: order.display_id,
        awb: String(awb),
        courier: info.courierName ?? null,
        tracking_url: label?.tracking_url || null,
        items,
        totals,
        invoice_number: invoiceNumber,
        contact_info,
      },
      attachments,
    });

    await fulfillmentModuleService.updateFulfillment(fulfillment.id, {
      metadata: {
        ...(fulfillment.metadata ?? {}),
        awb_email_sent_at: new Date().toISOString(),
      },
    });
  } catch (e: any) {
    logger.error(
      `order.fulfillment_created: failed to send AWB email for order ${data.order_id}: ${e?.message}`
    );
  }
}

export const config: SubscriberConfig = {
  event: "order.fulfillment_created",
};
