import { SubscriberArgs, type SubscriberConfig } from "@medusajs/framework";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import { ICacheService } from "@medusajs/framework/types";
import {
  REVOKED_ADMIN_TOKEN_CACHE_PREFIX,
  REVOKED_ADMIN_TOKEN_TTL_SECONDS,
} from "../lib/revoked-admin-token";

export default async function handleUserDeleted({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const logger = container.resolve("logger");
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const authModuleService = container.resolve(Modules.AUTH);
  const cache = container.resolve<ICacheService>(Modules.CACHE);

  // Fallback pentru stergeri care NU trec prin `DELETE /admin/users/:id`
  // (ex. un script care ruleaza `deleteUsersWorkflow` direct). Pentru ruta
  // standard de Admin, revocarea deja s-a scris in cache sincron, in
  // `revokeTokenOnUserDelete` (vezi `src/api/middlewares/`), inainte ca
  // acest event asincron sa apuce sa se proceseze.
  try {
    const { data: users } = await query.graph({
      entity: "user",
      fields: ["id", "email"],
      filters: { id: data.id },
      withDeleted: true,
    });

    const email = users[0]?.email;

    if (!email) {
      return;
    }

    const providerIdentities = await authModuleService.listProviderIdentities(
      {
        entity_id: email,
        provider: "emailpass",
      }
    );

    const authIdentityIds = [
      ...new Set(
        providerIdentities
          .map((pi) => pi.auth_identity_id)
          .filter((id): id is string => !!id)
      ),
    ];

    if (authIdentityIds.length) {
      // Scriem revocarea INAINTE de stergere: daca stergerea auth_identity
      // esueaza la jumatate, tot vrem tokenul respins pe loc.
      await Promise.all(
        authIdentityIds.map((id) =>
          cache.set(
            `${REVOKED_ADMIN_TOKEN_CACHE_PREFIX}${id}`,
            true,
            REVOKED_ADMIN_TOKEN_TTL_SECONDS
          )
        )
      );
      await authModuleService.deleteAuthIdentities(authIdentityIds);
    }
  } catch (error) {
    logger.error(
      `Failed to clean up auth identity for deleted user ${data.id}: ${error.message}`
    );
  }
}

export const config: SubscriberConfig = {
  event: "user.deleted",
};
