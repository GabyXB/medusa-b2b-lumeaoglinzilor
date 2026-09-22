import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import {
  anonymizeCustomerStep,
  getCustomerDeletionContextStep,
  maybeDeleteEmployeeCompanyStep,
  revokeAndDeleteCustomerAuthStep,
  sendAccountDeletedEmailStep,
} from "../steps";

type DeleteCustomerAccountInput = {
  customerId: string;
};

/**
 * Task 29 (GDPR art. 17) - stergere self-service de cont. Ordinea conteaza:
 * 1. captureaza email + compania (daca era admin de firma) INAINTE de
 *    anonimizare - altfel nu mai gasim auth_identity dupa.
 * 2. revoca tokenul deja emis + sterge auth_identity/provider_identity,
 *    sincron (nu asteapta subscriber-ul async pe `customer.deleted`).
 * 3. anonimizeaza clientul + adresele lui, soft-delete (comenzile raman,
 *    anonimizate - decizie owner, fara termen de retentie acum).
 * 4. daca era admin de firma, sterge (soft-delete) si compania - decizie
 *    owner.
 * 5. trimite emailul de confirmare pe adresa originala.
 */
export const deleteCustomerAccountWorkflow = createWorkflow(
  "delete-customer-account",
  function (input: DeleteCustomerAccountInput) {
    const context = getCustomerDeletionContextStep(input);

    revokeAndDeleteCustomerAuthStep({ email: context.email });

    anonymizeCustomerStep({ customerId: input.customerId });

    maybeDeleteEmployeeCompanyStep({ companyId: context.companyId });

    sendAccountDeletedEmailStep({ email: context.email });

    return new WorkflowResponse(undefined);
  }
);
