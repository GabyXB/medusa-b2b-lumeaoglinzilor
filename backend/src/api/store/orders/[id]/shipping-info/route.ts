import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { INVOICE_MODULE } from "../../../../../modules/invoice";
import type InvoiceModuleService from "../../../../../modules/invoice/service";

const COLETE_ONLINE_PROVIDER_ID = "colete-online_colete-online";

// GET /store/orders/:id/shipping-info
// Invoice PDF + AWB for the authenticated customer's own order.
export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const orderId = req.params.id;
  const { customer_id } = (req.auth_context?.app_metadata ?? {}) as {
    customer_id?: string;
  };

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const { data: [order] } = await query.graph({
    entity: "order",
    fields: [
      "id",
      "customer_id",
      "fulfillments.provider_id",
      "fulfillments.data",
      "fulfillments.labels.tracking_number",
      "fulfillments.labels.tracking_url",
      "fulfillments.shipped_at",
      "fulfillments.delivered_at",
      "fulfillments.canceled_at",
    ],
    filters: { id: orderId },
  });

  if (!order || (customer_id && order.customer_id !== customer_id)) {
    // don't disclose whether the order exists
    res.status(404).json({ message: "Comanda nu a fost găsită." });
    return;
  }

  const invoiceService =
    req.scope.resolve<InvoiceModuleService>(INVOICE_MODULE);
  const [invoiceRow] = await invoiceService.listInvoices({ order_id: orderId });

  const invoice = invoiceRow
    ? {
        formatted_number: invoiceRow.formatted_number,
        issued_at: invoiceRow.issued_at,
        pdf_url: invoiceRow.pdf_url,
      }
    : null;

  const coleteFulfillment = (order.fulfillments ?? []).find(
    (f: any) => f?.provider_id === COLETE_ONLINE_PROVIDER_ID
  ) as any;

  const awbNumber =
    coleteFulfillment?.data?.awb ||
    coleteFulfillment?.labels?.[0]?.tracking_number ||
    null;

  // fulfillment.data is written only by our own sync job (see
  // jobs/sync-colete-online-order-status.ts), which already restricts it to
  // this exact shape - still validated defensively here in case older
  // fulfillments predate that job or the shape ever drifts.
  const trackingState = coleteFulfillment?.canceled_at
    ? null
    : ["delivered", "in_transit", "problem", "pending"].includes(
        coleteFulfillment?.data?.tracking_state
      )
    ? (coleteFulfillment.data.tracking_state as string)
    : null;

  const rawHistory = Array.isArray(coleteFulfillment?.data?.tracking_history)
    ? (coleteFulfillment.data.tracking_history as unknown[])
    : [];
  const trackingHistory = rawHistory
    .filter(
      (event): event is { date: unknown; code: unknown; text: unknown; details: unknown } =>
        !!event && typeof event === "object"
    )
    .map((event) => ({
      date: String(event.date ?? ""),
      code: Number(event.code) || null,
      text: String(event.text ?? ""),
      details: String(event.details ?? ""),
    }));

  const awb = awbNumber
    ? {
        number: String(awbNumber),
        courier: coleteFulfillment?.data?.courierName ?? null,
        tracking_url: coleteFulfillment?.labels?.[0]?.tracking_url || null,
        status: trackingState,
        delivered_at: coleteFulfillment?.delivered_at ?? null,
        history: trackingHistory,
      }
    : null;

  res.json({ invoice, awb });
};
