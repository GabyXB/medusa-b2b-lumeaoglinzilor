import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";

/**
 * Task 32 (integritate date, decizie owner): o firma nu poate ramane fara
 * niciun admin. Fara garda asta, ultimul admin isi putea sterge propriul cont
 * de angajat (sau se putea auto-retrograda), firma ramanand la 0 angajati -
 * stare pe care `ensureCompanyAccess({ allowBootstrap: true })` o trateaza ca
 * "firma noua, oricine se poate adauga admin", permitand oricui neasociat sa
 * revendice o firma existenta, desi goala legitim.
 *
 * Se ruleaza inainte de orice stergere/retrogradare de angajat (`delete-employees`,
 * `update-employees` cand `is_admin` devine `false`). Ia id-ul (sau id-urile)
 * angajatilor care urmeaza sa NU mai fie admin si verifica, per firma afectata,
 * ca mai ramane cel putin un alt admin activ.
 */
export const ensureNotLastAdminStep = createStep(
  "ensure-not-last-admin",
  async (input: string | string[], { container }) => {
    const ids = Array.isArray(input) ? input : [input];
    const query = container.resolve(ContainerRegistrationKeys.QUERY);

    const { data: targets } = await query.graph({
      entity: "employee",
      fields: ["id", "is_admin", "company.id"],
      filters: { id: ids },
    });

    const adminTargets = targets.filter((e: any) => e.is_admin);
    if (!adminTargets.length) {
      return new StepResponse(undefined);
    }

    const removedIds = new Set(ids);
    const companyIds = [
      ...new Set(
        adminTargets.map((e: any) => e.company?.id).filter(Boolean)
      ),
    ];

    const { data: companies } = await query.graph({
      entity: "company",
      fields: ["id", "employees.id", "employees.is_admin"],
      filters: { id: companyIds },
    });

    for (const company of companies) {
      const remainingAdmins = ((company as any).employees ?? []).filter(
        (e: any) => e.is_admin && !removedIds.has(e.id)
      );

      if (remainingAdmins.length === 0) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          "Cannot remove the last admin of a company"
        );
      }
    }

    return new StepResponse(undefined);
  }
);
