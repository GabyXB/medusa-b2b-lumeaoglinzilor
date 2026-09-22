import { completeCartWorkflow } from "@medusajs/core-flows";
import { StepResponse } from "@medusajs/framework/workflows-sdk";
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";
import { getCartApprovalStatus } from "../../utils/get-cart-approval-status";
import { checkSpendingLimit } from "../../utils/check-spending-limit";
import { ApprovalStatusType } from "../../types/approval";
import { HttpTypes } from "@medusajs/framework/types";
completeCartWorkflow.hooks.validate(async ({ cart }, { container }) => {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);

  const {
    data: [queryCart],
  } = await query.graph({
    entity: "cart",
    fields: [
      "approvals.*",
      "customer_id",
      "total",
      "company.approval_settings.requires_admin_approval",
      "company.approval_settings.requires_sales_manager_approval",
      "approval_status.status",
    ],
    filters: {
      id: cart.id,
    },
  });

  // Check if cart is pending approval
  const { isPendingApproval } = getCartApprovalStatus(queryCart);

  if (isPendingApproval) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Cart is pending approval");
  }

  // Enforcement server-side al cerinței de aprobare (securitate §5.8 / Faza 3.5):
  // storefront-ul (payment-button) e singurul care bloca finalizarea când firma
  // cere aprobare — un apel direct la `POST /store/carts/:id/complete` fără să
  // fi creat vreo aprobare trecea nestingherit. `approval_status.status` e
  // rollup-ul autoritar (devine APPROVED doar când nu mai sunt aprobări PENDING).
  const settings = (queryCart as any).company?.approval_settings;
  const requiresApproval = !!(
    settings?.requires_admin_approval ||
    settings?.requires_sales_manager_approval
  );

  if (
    requiresApproval &&
    (queryCart as any).approval_status?.status !== ApprovalStatusType.APPROVED
  ) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Cart requires approval before it can be completed"
    );
  }

  // Check if spending limit will be exceeded
  if (queryCart.customer_id) {
    // planificare_2.md A.4.1: `pg_advisory_xact_lock` serializeaza verificarile
    // concurente pentru ACELASI angajat, ca doua completari simultane sa nu
    // citeasca amandoua acelasi "cheltuit pana acum" inainte ca vreuna sa fi
    // fost inregistrata. Lock-ul e legat de tranzactia knex (se elibereaza
    // automat la commit/rollback), deci nu conteaza pe ce conexiune din pool
    // ruleaza `query.graph` de mai jos.
    //
    // Limitare cunoscuta: lock-ul acopera doar verificarea din acest hook, nu
    // si scrierea efectiva a comenzii (care se intampla in pasii ulteriori ai
    // workflow-ului, in afara controlului acestui hook - Medusa nu expune un
    // hook "dupa creare"). Ramane o fereastra ingusta intre "verificarea A a
    // trecut" si "comanda A e scrisa in DB", in care o verificare B concurenta
    // ar putea trece si ea. Inchiderea completa ar necesita suprascrierea
    // rutei `/store/carts/:id/complete` in intregime - disproportionat pentru
    // o limita interna de cheltuieli (nu e o granita de plata/frauda).
    const knex = container.resolve(ContainerRegistrationKeys.PG_CONNECTION);

    await knex.transaction(async (trx: any) => {
      await trx.raw("select pg_advisory_xact_lock(hashtext(?))", [
        queryCart.customer_id,
      ]);

      const {
        data: [customer],
      } = await query.graph({
        entity: "customer",
        fields: [
          "employee.spending_limit",
          "employee.company.spending_limit_reset_frequency",
          "orders.total",
          "orders.created_at",
        ],
        filters: {
          id: queryCart.customer_id as string,
        },
      });

      if (customer.employee?.spending_limit) {
        const spendLimitExceeded = checkSpendingLimit(
          queryCart as any,
          customer as any
        );

        if (spendLimitExceeded) {
          throw new MedusaError(
            MedusaError.Types.INVALID_DATA,
            "Cart total exceeds spending limit"
          );
        }
      }
    });
  }

  return new StepResponse(undefined, null);
});
