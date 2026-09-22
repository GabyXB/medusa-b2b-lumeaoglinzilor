import {
  AuthenticatedMedusaRequest,
  MedusaNextFunction,
  MedusaResponse,
} from "@medusajs/framework";
import { Modules } from "@medusajs/framework/utils";
import { ICacheService } from "@medusajs/framework/types";
import { REVOKED_ADMIN_TOKEN_CACHE_PREFIX } from "../../lib/revoked-admin-token";

/**
 * Medusa JWT-urile sunt stateless: stergerea unui user (`user.deleted`) nu
 * invalideaza tokenul deja emis (bug documentat in `task_owner/02` C.11).
 * `src/subscribers/user-deleted.ts` scrie `auth_identity_id`-ul in cache la
 * stergere; garda asta respinge orice cerere `/admin/*` care mai foloseste
 * un token cu acel `auth_identity_id`, indiferent cat mai are pana expira.
 */
export const ensureTokenNotRevoked = () => {
  return async (
    req: AuthenticatedMedusaRequest,
    res: MedusaResponse,
    next: MedusaNextFunction
  ) => {
    const authIdentityId = req.auth_context?.auth_identity_id;
    if (!authIdentityId) {
      return next();
    }

    try {
      const cache = req.scope.resolve<ICacheService>(Modules.CACHE);
      const revoked = await cache.get(
        `${REVOKED_ADMIN_TOKEN_CACHE_PREFIX}${authIdentityId}`
      );
      if (revoked) {
        return res.status(401).json({ message: "Unauthorized" });
      }
    } catch {
      // cache indisponibil - fail-open, nu bloca tot Admin-ul pentru asta
    }

    return next();
  };
};
