import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { Modules } from "@medusajs/framework/utils";
import { ICacheService } from "@medusajs/framework/types";
import {
  REVOKED_CUSTOMER_TOKEN_CACHE_PREFIX,
  REVOKED_CUSTOMER_TOKEN_TTL_SECONDS,
} from "../../../lib/revoked-customer-token";

/**
 * Scrie revocarea in cache SINCRON (in acelasi request cu stergerea), apoi
 * sterge auth_identity/provider_identity - exact pattern-ul de la offboarding
 * admin (`revoke-token-on-user-delete.ts`), adaptat pentru autostergerea de
 * cont a clientului (task 29, GDPR art. 17). Subscriber-ul existent
 * `customer-deleted.ts` mai ruleaza si el (async, pe `customer.deleted`) ca
 * plasa de siguranta, dar pana atunci email-ul e deja anonimizat - de-asta
 * treaba grea se face aici, sincron, cu email-ul original.
 */
export const revokeAndDeleteCustomerAuthStep = createStep(
  "revoke-and-delete-customer-auth",
  async (input: { email: string }, { container }) => {
    const authModuleService = container.resolve(Modules.AUTH);
    const cache = container.resolve<ICacheService>(Modules.CACHE);

    const providerIdentities = await authModuleService.listProviderIdentities({
      entity_id: input.email,
      provider: "emailpass",
    });

    const authIdentityIds = [
      ...new Set(
        providerIdentities
          .map((pi) => pi.auth_identity_id)
          .filter((id): id is string => !!id)
      ),
    ];

    if (!authIdentityIds.length) {
      return new StepResponse(undefined);
    }

    try {
      await Promise.all(
        authIdentityIds.map((id) =>
          cache.set(
            `${REVOKED_CUSTOMER_TOKEN_CACHE_PREFIX}${id}`,
            true,
            REVOKED_CUSTOMER_TOKEN_TTL_SECONDS
          )
        )
      );
    } catch {
      // cache indisponibil - nu blocam stergerea efectiva a identitatii
    }

    await authModuleService.deleteAuthIdentities(authIdentityIds);

    return new StepResponse(undefined);
  }
);
