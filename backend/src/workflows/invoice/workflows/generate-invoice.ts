import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import {
  generateInvoiceStep,
  type GenerateInvoiceInput,
} from "../steps/generate-invoice";

/**
 * Generates (or returns the existing) invoice for an order and returns the PDF
 * as base64 so a caller - typically the `order.placed` subscriber - can attach
 * it to the confirmation email without a second storage round-trip.
 */
export const generateInvoiceWorkflow = createWorkflow(
  "generate-invoice",
  function (input: GenerateInvoiceInput) {
    return new WorkflowResponse(generateInvoiceStep(input));
  }
);
