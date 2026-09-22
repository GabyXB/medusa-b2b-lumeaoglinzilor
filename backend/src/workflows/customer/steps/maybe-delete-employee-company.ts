import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { deleteCompaniesWorkflow } from "../../company/workflows/delete-companies";

/**
 * Decizie owner: daca userul care isi sterge contul era admin de firma
 * (`employee.is_admin`), se sterge (soft-delete) si compania, nu doar
 * contul lui de client.
 */
export const maybeDeleteEmployeeCompanyStep = createStep(
  "maybe-delete-employee-company",
  async (input: { companyId: string | null }) => {
    if (!input.companyId) {
      return new StepResponse(undefined);
    }

    await deleteCompaniesWorkflow.run({
      input: { id: input.companyId },
    });

    return new StepResponse(undefined);
  }
);
