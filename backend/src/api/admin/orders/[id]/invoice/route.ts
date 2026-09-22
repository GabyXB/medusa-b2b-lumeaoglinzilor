import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import { INVOICE_MODULE } from "../../../../../modules/invoice";
import type InvoiceModuleService from "../../../../../modules/invoice/service";
import { generateInvoiceWorkflow } from "../../../../../workflows/invoice";

// GET  /admin/orders/:id/invoice  -> the invoice row for this order (or 404)
// POST /admin/orders/:id/invoice  -> generate one now (idempotent)

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const service = req.scope.resolve<InvoiceModuleService>(INVOICE_MODULE);
  const [invoice] = await service.listInvoices({ order_id: req.params.id });

  if (!invoice) {
    res.status(404).json({ message: "Nicio factură pentru această comandă." });
    return;
  }

  res.json({ invoice });
};

export const POST = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const { result } = await generateInvoiceWorkflow(req.scope).run({
    input: { order_id: req.params.id },
  });

  res.json({ invoice: result.invoice, created: result.created });
};
