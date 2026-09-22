import {
  AuthenticatedMedusaRequest,
  MedusaNextFunction,
  MedusaResponse,
} from "@medusajs/framework";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import { ICacheService } from "@medusajs/framework/types";
import {
  REVOKED_ADMIN_TOKEN_CACHE_PREFIX,
  REVOKED_ADMIN_TOKEN_TTL_SECONDS,
} from "../../lib/revoked-admin-token";

/**
 * `DELETE /admin/users/:id` foloseste `removeUserAccountWorkflow`, care sterge
 * `auth_identity` SINCRON, ca parte din acelasi request - inainte ca orice
 * subscriber pe `user.deleted` (async, prin coada de evenimente) sa apuce sa
 * mai gaseasca ceva de sters. De asta revocarea trebuie scrisa in cache AICI,
 * inainte de a lasa cererea sa ajunga la handler-ul de stergere, nu dupa.
 */
export const revokeTokenOnUserDelete = () => {
  return async (
    req: AuthenticatedMedusaRequest,
    res: MedusaResponse,
    next: MedusaNextFunction
  ) => {
    const userId = req.params?.id;

    try {
      if (userId) {
        const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
        const cache = req.scope.resolve<ICacheService>(Modules.CACHE);

        const { data: authIdentities } = await query.graph({
          entity: "auth_identity",
          fields: ["id"],
          filters: {
            app_metadata: { user_id: userId },
          } as any,
        });

        await Promise.all(
          authIdentities.map((ai: { id: string }) =>
            cache.set(
              `${REVOKED_ADMIN_TOKEN_CACHE_PREFIX}${ai.id}`,
              true,
              REVOKED_ADMIN_TOKEN_TTL_SECONDS
            )
          )
        );
      }
    } catch (error) {
      try {
        req.scope
          .resolve(ContainerRegistrationKeys.LOGGER)
          .error(
            `[revokeTokenOnUserDelete] failed to pre-revoke token for user ${userId}: ${
              (error as Error).message
            }`
          );
      } catch {
        // logger indisponibil - continuam oricum, nu blocam stergerea
      }
    }

    return next();
  };
};
