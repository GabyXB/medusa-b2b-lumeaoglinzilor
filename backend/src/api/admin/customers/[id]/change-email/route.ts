import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import {
  updateCustomersWorkflow,
  generateResetPasswordTokenWorkflow,
} from "@medusajs/core-flows";
import { AdminChangeCustomerEmailType } from "../../validators";

export const POST = async (
  req: MedusaRequest<AdminChangeCustomerEmailType>,
  res: MedusaResponse
) => {
  const { id } = req.params;
  // `validateAndTransformBody` (middlewares.ts) validează formatul + normalizează
  // (trim + lowercase).
  const normalizedEmail = req.validatedBody.email;

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const {
    data: [customer],
  } = await query.graph(
    {
      entity: "customer",
      fields: ["id", "email"],
      filters: { id },
    },
    { throwIfKeyNotFound: true }
  );

  if (customer.email === normalizedEmail) {
    return res.json({ customer });
  }

  const {
    data: existingWithEmail,
  } = await query.graph({
    entity: "customer",
    fields: ["id"],
    filters: { email: normalizedEmail },
  });

  if (existingWithEmail.length > 0) {
    return res
      .status(400)
      .json({ message: "Există deja un client cu acest email." });
  }

  if (!customer.email) {
    return res
      .status(400)
      .json({ message: "Acest client nu are un email." });
  }

  const authModuleService = req.scope.resolve(Modules.AUTH);
  const oldEmail = customer.email;

  await updateCustomersWorkflow(req.scope).run({
    input: {
      selector: { id },
      update: { email: normalizedEmail },
    },
  });

  const providerIdentities = await authModuleService.listProviderIdentities({
    entity_id: oldEmail,
    provider: "emailpass",
  });

  for (const providerIdentity of providerIdentities) {
    await authModuleService.updateProviderIdentities({
      id: providerIdentity.id,
      entity_id: normalizedEmail,
    });
  }

  // Client cu login Google: sincronizează și email-ul din metadata identității
  // Google (folosit doar pentru afișare / linking), ca să nu rămână vechi.
  const customerAuthIdentities = await authModuleService.listAuthIdentities({
    app_metadata: { customer_id: id },
  });
  for (const ai of customerAuthIdentities) {
    const googleIdentities = await authModuleService.listProviderIdentities({
      auth_identity_id: ai.id,
      provider: "google",
    });
    for (const gi of googleIdentities) {
      const meta = (gi.user_metadata ?? {}) as Record<string, unknown>;
      await authModuleService.updateProviderIdentities({
        id: gi.id,
        user_metadata: { ...meta, email: normalizedEmail },
      });
    }
  }

  if (providerIdentities.length > 0) {
    const { http } = req.scope.resolve(
      ContainerRegistrationKeys.CONFIG_MODULE
    ).projectConfig;

    await generateResetPasswordTokenWorkflow(req.scope).run({
      input: {
        entityId: normalizedEmail,
        actorType: "customer",
        provider: "emailpass",
        secret: http.jwtSecret,
        jwtOptions: http.jwtOptions,
      },
      throwOnError: false,
    });
  }

  const {
    data: [updatedCustomer],
  } = await query.graph({
    entity: "customer",
    fields: ["id", "email"],
    filters: { id },
  });

  res.json({ customer: updatedCustomer });
};
