import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { ApprovalStatusType } from "../../../../../types/approval";
import { createApprovalsWorkflow } from "../../../../../workflows/approval/workflows";

export const POST = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const { id: cartId } = req.params;
  const { customer_id } = req.auth_context.app_metadata as {
    customer_id: string;
  };

  // Autorizare obiect (securitate §5.4 / Faza 3.1): coșul trebuie să aparțină
  // firmei clientului — altfel se puteau crea approval-uri pe coșurile altei firme.
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const {
    data: [customer],
  } = await query.graph({
    entity: "customer",
    fields: ["employee.company.id"],
    filters: { id: customer_id },
  });
  const actorCompanyId = (customer as any)?.employee?.company?.id;

  const {
    data: [cart],
  } = await query.graph({
    entity: "cart",
    fields: ["id", "company.id"],
    filters: { id: cartId },
  });
  const cartCompanyId = (cart as any)?.company?.id;

  if (!cart || !actorCompanyId || cartCompanyId !== actorCompanyId) {
    return res.status(403).json({ message: "Forbidden" });
  }

  const { result: approvals, errors } = await createApprovalsWorkflow.run({
    input: {
      created_by: customer_id,
      cart_id: cartId,
      status: ApprovalStatusType.PENDING,
    },
    container: req.scope,
    throwOnError: false,
  });

  if (errors.length > 0) {
    res.status(400).json({
      message: errors[0].error.message,
      code: "INVALID_DATA",
    });
    return;
  }

  res.json({ approvals });
};
