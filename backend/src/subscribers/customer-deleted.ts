import { SubscriberArgs, type SubscriberConfig } from "@medusajs/framework";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";

export default async function handleCustomerDeleted({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const logger = container.resolve("logger");
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const authModuleService = container.resolve(Modules.AUTH);

  try {
    const { data: customers } = await query.graph({
      entity: "customer",
      fields: ["id", "email"],
      filters: { id: data.id },
      withDeleted: true,
    });

    const email = customers[0]?.email;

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
      await authModuleService.deleteAuthIdentities(authIdentityIds);
    }
  } catch (error) {
    logger.error(
      `Failed to clean up auth identity for deleted customer ${data.id}: ${error.message}`
    );
  }
}

export const config: SubscriberConfig = {
  event: "customer.deleted",
};
