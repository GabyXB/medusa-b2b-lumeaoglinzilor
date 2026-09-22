import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import {
  deleteEmployeesWorkflow,
  updateEmployeesWorkflow,
} from "../../../../../../workflows/employee/workflows";
import {
  StoreGetEmployeeParamsType,
  StoreUpdateEmployeeType,
} from "../../../validators";

/**
 * Task 32 (IDOR): `ensureCompanyAccess` (middleware) verifica doar ca actorul e
 * admin al firmei `:id` din URL - NU ca `employeeId` chiar apartine acelei firme.
 * Fara verificarea asta, un admin al firmei A putea trimite `:id` = firma lui
 * (trece garda) + `employeeId` = un angajat al firmei B in URL, si:
 *  - DELETE: stergea angajatul firmei B (`deleteEmployeesStep` nu verifica firma deloc);
 *  - POST: `updateEmployeesStep` trimite `company_id` mai departe la
 *    `companyModuleService.updateEmployees({id, company_id, ...})`, care il trateaza
 *    ca un camp de SETAT, nu ca filtru - deci REALOCA angajatul firmei B la firma A.
 */
async function assertEmployeeBelongsToCompany(
  req: MedusaRequest,
  res: MedusaResponse
): Promise<boolean> {
  const { id: companyId, employeeId } = req.params;
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const {
    data: [employee],
  } = await query.graph({
    entity: "employee",
    fields: ["id", "company.id"],
    filters: { id: employeeId },
  });

  if (!employee || (employee as any)?.company?.id !== companyId) {
    res.status(404).json({ message: "Employee not found" });
    return false;
  }

  return true;
}

export const GET = async (
  req: MedusaRequest<StoreGetEmployeeParamsType>,
  res: MedusaResponse
) => {
  const { employeeId } = req.params;

  if (!(await assertEmployeeBelongsToCompany(req, res))) {
    return;
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const {
    data: [employee],
  } = await query.graph(
    {
      entity: "employee",
      // TODO: fix this
      fields: req.queryConfig.fields,
      filters: {
        ...req.filterableFields,
        id: employeeId,
      },
    },
    { throwIfKeyNotFound: true }
  );

  res.json({ employee });
};

export const POST = async (
  req: MedusaRequest<StoreUpdateEmployeeType>,
  res: MedusaResponse
) => {
  const { id, employeeId } = req.params;

  if (!(await assertEmployeeBelongsToCompany(req, res))) {
    return;
  }

  const { spending_limit, is_admin } = req.validatedBody;
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  await updateEmployeesWorkflow.run({
    input: {
      id: employeeId,
      company_id: id,
      spending_limit,
      is_admin,
    },
    container: req.scope,
  });

  const {
    data: [employee],
  } = await query.graph(
    {
      entity: "employee",
      // TODO: fix this
      fields: req.queryConfig.fields,
      filters: {
        ...req.filterableFields,
        id: employeeId,
      },
    },
    { throwIfKeyNotFound: true }
  );

  res.json({ employee });
};

export const DELETE = async (req: MedusaRequest, res: MedusaResponse) => {
  const { employeeId } = req.params;

  if (!(await assertEmployeeBelongsToCompany(req, res))) {
    return;
  }

  await deleteEmployeesWorkflow.run({
    input: [employeeId],
    container: req.scope,
  });

  res.json({
    id: employeeId,
    object: "employee",
    deleted: true,
  });
};
