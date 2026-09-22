import {
  AuthenticatedMedusaRequest,
  MedusaNextFunction,
  MedusaResponse,
} from "@medusajs/framework";
import { Modules } from "@medusajs/framework/utils";
import { ICacheService } from "@medusajs/framework/types";
import { REVOKED_CUSTOMER_TOKEN_CACHE_PREFIX } from "../../lib/revoked-customer-token";

/**
 * Medusa JWT-urile sunt stateless: stergerea unui cont de client
 * (`DELETE /store/customers/me`, task 29 GDPR) nu invalideaza tokenul deja
 * emis. `delete-customer-account` workflow scrie `auth_identity_id`-ul in
 * cache SINCRON, in acelasi request, inainte de a sterge identitatea; garda
 * asta respinge orice cerere `/store/*` care mai foloseste un token cu acel
 * `auth_identity_id`, indiferent cat mai are pana expira. Acelasi pattern ca
 * `revoked-admin-token.ts`.
 */
export const ensureCustomerTokenNotRevoked = () => {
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
        `${REVOKED_CUSTOMER_TOKEN_CACHE_PREFIX}${authIdentityId}`
      );
      if (revoked) {
        return res.status(401).json({ message: "Unauthorized" });
      }
    } catch {
      // cache indisponibil - fail-open, nu bloca tot Store-ul pentru asta
    }

    return next();
  };
};
