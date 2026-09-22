import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";

export type CustomerDeletionContext = {
  customerId: string;
  email: string;
  companyId: string | null;
};

/**
 * Captureaza datele necesare stergerii ÎNAINTE de anonimizare: email-ul
 * original (necesar ca sa gasim auth_identity si sa trimitem emailul de
 * confirmare) + compania al carei admin e clientul, daca e cazul (owner:
 * daca userul sters era admin de firma, se sterge si compania).
 */
export const getCustomerDeletionContextStep = createStep(
  "get-customer-deletion-context",
  async (
    input: { customerId: string },
    { container }
  ): Promise<StepResponse<CustomerDeletionContext>> => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);

    const { data: customers } = await query.graph({
      entity: "customer",
      fields: [
        "id",
        "email",
        "employee.id",
        "employee.is_admin",
        "employee.company.id",
      ],
      filters: { id: input.customerId },
    });

    const customer = customers[0];
    const employee = (customer as any)?.employee;

    return new StepResponse({
      customerId: input.customerId,
      email: customer?.email as string,
      companyId: employee?.is_admin ? employee.company?.id ?? null : null,
    });
  }
);
