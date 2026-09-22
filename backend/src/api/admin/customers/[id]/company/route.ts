import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const { id } = req.params;
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const { data } = await query.graph({
    entity: "customer",
    fields: ["id", "employee.id", "employee.company.*"],
    filters: { id },
  });

  const customer = data[0];

  if (!customer) {
    return res.status(404).json({ message: "Customer not found" });
  }

  res.json({ company: customer.employee?.company ?? null });
};
