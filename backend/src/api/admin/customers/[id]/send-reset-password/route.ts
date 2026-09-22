import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import { generateResetPasswordTokenWorkflow } from "@medusajs/core-flows";
import { ensureEmailpassIdentity } from "../../../../../lib/ensure-emailpass-identity";

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const { id } = req.params;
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

  if (!customer.email) {
    return res
      .status(400)
      .json({ message: "Acest client nu are un email." });
  }

  // Client creat prin Google (fără identitate emailpass): o creăm acum, ca
  // link-ul de resetare parolă să aibă pe ce acționa la consum.
  try {
    await ensureEmailpassIdentity(
      req.scope.resolve(Modules.AUTH),
      customer.id,
      customer.email
    );
  } catch {
    // Best-effort — dacă există deja, e ok; workflow-ul de mai jos e idempotent.
  }

  const { http } = req.scope.resolve(
    ContainerRegistrationKeys.CONFIG_MODULE
  ).projectConfig;

  await generateResetPasswordTokenWorkflow(req.scope).run({
    input: {
      entityId: customer.email,
      actorType: "customer",
      provider: "emailpass",
      secret: http.jwtSecret,
      jwtOptions: http.jwtOptions,
    },
    throwOnError: false,
  });

  res.json({ success: true });
};
