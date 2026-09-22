import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import { Modules } from "@medusajs/framework/utils";
import { deleteCustomerAccountWorkflow } from "../../../../workflows/customer/workflows/delete-customer-account";

/**
 * Task 29 (GDPR art. 17) - stergere self-service de cont. Cere parola in
 * body ca sa confirme identitatea (contul poate fi sters imediat, fara
 * fereastra de gratie - decizie owner), apoi ruleaza workflow-ul care
 * anonimizeaza clientul + adresele, revoca tokenul si sterge auth_identity,
 * sterge compania daca era admin de firma, si trimite email de confirmare.
 */
export const DELETE = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const customerId = req.auth_context?.actor_id;
  if (!customerId) {
    return res.status(401).json({ message: "Not authenticated." });
  }

  const { password } = (req.body ?? {}) as { password?: string };
  if (!password || typeof password !== "string") {
    return res.status(400).json({ message: "Password is required." });
  }

  const customerModuleService: any = req.scope.resolve(Modules.CUSTOMER);
  const customer = await customerModuleService.retrieveCustomer(customerId);

  const authModuleService: any = req.scope.resolve(Modules.AUTH);
  const { success } = await authModuleService.authenticate("emailpass", {
    body: { email: customer.email, password },
  });

  if (!success) {
    return res.status(401).json({ message: "Parolă incorectă." });
  }

  await deleteCustomerAccountWorkflow(req.scope).run({
    input: { customerId },
  });

  res.status(200).json({ deleted: true });
};
