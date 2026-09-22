import {
  SubscriberArgs,
  type SubscriberConfig,
  type MedusaContainer,
} from "@medusajs/framework";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import { createOrderFulfillmentWorkflow } from "@medusajs/medusa/core-flows";
import { generateInvoiceWorkflow } from "../workflows/invoice";
import { INVOICE_MODULE } from "../modules/invoice";
import type InvoiceModuleService from "../modules/invoice/service";
import { COMPANY_MODULE } from "../modules/company";
import { getEmailContactInfo } from "../lib/email-contact-info";

type OrderPlacedPayload = { id: string };

const COLETE_ONLINE_PROVIDER_ID = "colete-online_colete-online";

/**
 * Creează link-ul `order-company` (citit de `generate-invoice.ts` pentru
 * CUI/Reg. Com.) - mutat aici din `createOrderWorkflow.hooks.orderCreated`
 * (vezi comentariul din `workflows/hooks/order-created.ts`): acolo comanda nu
 * era încă vizibilă în afara tranzacției care o crea. `order.placed` se
 * declanșează după commit, deci datele sunt garantat disponibile.
 *
 * Fail-closed: `metadata.company_id` e moștenit din `cart.metadata`
 * (client-controlat la creare coș) - nu se creează link-ul decât dacă
 * clientul comenzii chiar e angajat al acelei firme. Niciodată nu blochează
 * comanda/factura - doar sare peste link dacă ceva nu se potrivește.
 */
async function linkOrderToCompany(container: MedusaContainer, orderId: string) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const remoteLink = container.resolve(ContainerRegistrationKeys.LINK);
  const orderModule = container.resolve(Modules.ORDER);

  try {
    const order: any = await orderModule.retrieveOrder(orderId, {
      select: ["id", "metadata", "customer_id"],
    });

    const claimedCompanyId = order?.metadata?.company_id as string | undefined;
    if (!claimedCompanyId) return;

    const orderCustomerId = order?.customer_id as string | undefined;
    if (!orderCustomerId) return;

    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const {
      data: [customer],
    } = await query.graph({
      entity: "customer",
      fields: ["employee.company_id"],
      filters: { id: orderCustomerId },
    });

    if ((customer as any)?.employee?.company_id !== claimedCompanyId) {
      logger.warn(
        `order.placed: order ${orderId} claims company ${claimedCompanyId} but its customer is not an employee of that company - not linking`
      );
      return;
    }

    await remoteLink.create({
      [Modules.ORDER]: { order_id: orderId },
      [COMPANY_MODULE]: { company_id: claimedCompanyId },
    });
  } catch (e: any) {
    logger.error(
      `order.placed: could not link order ${orderId} to a company: ${e?.message}`
    );
  }
}

/**
 * Auto-create a Colete Online fulfillment (which generates the AWB) for the
 * order. Idempotent: skips if the order already has an active Colete Online
 * fulfillment. Never throws - a courier API failure must not break the sale;
 * the admin can still create the fulfillment manually.
 */
async function autoCreateAwb(container: MedusaContainer, orderId: string) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const orderModule = container.resolve(Modules.ORDER);

  try {
    // fulfillments live in another module - reachable via the link (query.graph)
    const { data: [linked] } = await query.graph({
      entity: "order",
      fields: [
        "id",
        "fulfillments.provider_id",
        "fulfillments.canceled_at",
      ],
      filters: { id: orderId },
    });
    if (!linked) return;

    const hasColete = (linked.fulfillments ?? []).some(
      (f: any) => f?.provider_id === COLETE_ONLINE_PROVIDER_ID && !f?.canceled_at
    );
    if (hasColete) return;

    // query.graph does not populate item.quantity reliably - use the order module
    const order: any = await orderModule.retrieveOrder(orderId, {
      select: ["id"],
      relations: ["items"],
    });

    const items = (order.items ?? [])
      .filter((it: any) => it?.id && Number(it.quantity) > 0)
      .map((it: any) => ({ id: it.id, quantity: Number(it.quantity) }));
    if (!items.length) return;

    await createOrderFulfillmentWorkflow(container).run({
      input: { order_id: orderId, items },
    });
    logger.info(`order.placed: AWB fulfillment created for order ${orderId}`);
  } catch (e: any) {
    logger.error(
      `order.placed: auto AWB creation failed for order ${orderId}: ${e?.message} - create it manually from Admin.`
    );
  }
}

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
 * On `order.placed`:
 *  1. generate (or reuse) the invoice for the order - workflow returns the PDF,
 *  2. send the customer an order-confirmation email with that PDF attached.
 *
 * Fully wrapped in try/catch: a mail or PDF failure never blocks the sale.
 * Idempotent via `invoice.email_sent_at` - a re-emitted event won't double-send.
 */
export default async function handleOrderPlaced({
  event: { data },
  container,
}: SubscriberArgs<OrderPlacedPayload>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const notificationModuleService = container.resolve("notification");
  const invoiceService =
    container.resolve<InvoiceModuleService>(INVOICE_MODULE);

  let invoice: Record<string, any> | undefined;
  let pdfBase64 = "";

  await linkOrderToCompany(container, data.id);

  try {
    const { result } = await generateInvoiceWorkflow(container).run({
      input: { order_id: data.id },
    });
    invoice = result.invoice;
    pdfBase64 = result.pdf_base64;
  } catch (e: any) {
    logger.error(
      `order.placed: invoice generation failed for order ${data.id}: ${e?.message}`
    );
  }

  // Kick off AWB creation regardless of the invoice/email outcome.
  await autoCreateAwb(container, data.id);

  if (!invoice) {
    return;
  }

  if (invoice.email_sent_at) {
    return;
  }

  const to = invoice.customer_email;
  if (!to) {
    logger.warn(
      `order.placed: no customer email for order ${data.id} - confirmation not sent.`
    );
    return;
  }

  const currency = invoice.currency_code as string;
  const lines = (invoice.lines_snapshot as Array<any>) ?? [];
  const billing = (invoice.billing_snapshot as any) ?? {};

  const items = lines.map((l) => ({
    name: l.description,
    qty: l.quantity,
    total: money(Number(l.line_total ?? 0), currency),
  }));

  const totals = [
    { label: "Valoare fără TVA", value: money(Number(invoice.subtotal ?? 0), currency) },
    {
      label: `TVA (${invoice.vat_rate ?? 0}%)`,
      value: money(Number(invoice.vat_amount ?? 0), currency),
    },
    {
      label: "Total",
      value: money(Number(invoice.total ?? 0), currency),
      strong: true,
    },
  ];

  const attachments = pdfBase64
    ? [
        {
          content: pdfBase64,
          filename: `factura-${invoice.formatted_number}.pdf`,
          content_type: "application/pdf",
        },
      ]
    : undefined;

  if (!attachments) {
    logger.warn(
      `order.placed: sending confirmation for order ${data.id} WITHOUT the invoice PDF (PDF unavailable).`
    );
  }

  try {
    const contact_info = await getEmailContactInfo(container);
    await notificationModuleService.createNotifications({
      to,
      channel: "email",
      template: "order-confirmation",
      idempotency_key: `order-confirmation-${data.id}`,
      data: {
        display_id: invoice.display_id,
        invoice_number: attachments ? invoice.formatted_number : "",
        items,
        totals,
        address_lines: billing.address_lines ?? [],
        payment_method_label: invoice.payment_method_label ?? "",
        contact_info,
      },
      attachments,
    });

    await invoiceService.updateInvoices({
      id: invoice.id,
      email_sent_at: new Date(),
    });
  } catch (e: any) {
    logger.error(
      `order.placed: failed to send confirmation email for order ${data.id}: ${e?.message}`
    );
  }
}

export const config: SubscriberConfig = {
  event: "order.placed",
};
