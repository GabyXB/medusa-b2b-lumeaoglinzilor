import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { Modules } from "@medusajs/framework/utils";
import { ICustomerModuleService } from "@medusajs/framework/types";

/**
 * GDPR art. 17: anonimizeaza datele personale ale clientului (nume, email,
 * telefon) + adresele lui, apoi soft-delete pe customer. Comenzile raman in
 * sistem (obligatie contabila) dar leaga catre acest customer anonimizat -
 * decizie owner, nu se sterg definitiv si nu se aplica un termen de retentie
 * acum (ramane la task 18).
 */
export const anonymizeCustomerStep = createStep(
  "anonymize-customer",
  async (input: { customerId: string }, { container }) => {
    const customerModuleService = container.resolve<ICustomerModuleService>(
      Modules.CUSTOMER
    );

    const anonymizedEmail = `deleted-${input.customerId}@deleted.invalid`;

    await customerModuleService.updateCustomerAddresses(
      { customer_id: input.customerId },
      {
        first_name: "Client",
        last_name: "șters",
        phone: null,
        company: null,
        address_1: "",
        address_2: null,
        city: "",
        province: null,
        postal_code: "",
      }
    );

    await customerModuleService.updateCustomers(input.customerId, {
      first_name: "Client",
      last_name: "șters",
      email: anonymizedEmail,
      phone: null,
      company_name: null,
      metadata: null,
    });

    await customerModuleService.softDeleteCustomers([input.customerId]);

    return new StepResponse(undefined);
  }
);
