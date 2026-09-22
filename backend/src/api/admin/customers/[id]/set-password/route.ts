import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import scryptKdf from "scrypt-kdf";
import { ensureEmailpassIdentity } from "../../../../../lib/ensure-emailpass-identity";
import { AdminSetCustomerPasswordType } from "../../validators";

const HASH_CONFIG = { logN: 15, r: 8, p: 1 };

export const POST = async (
  req: MedusaRequest<AdminSetCustomerPasswordType>,
  res: MedusaResponse
) => {
  const { id } = req.params;
  // Regula (min 8 + o cifră) e validată de `validateAndTransformBody` în middlewares.ts.
  const { password } = req.validatedBody;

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

  if (password.trim().toLowerCase() === customer.email.trim().toLowerCase()) {
    return res
      .status(400)
      .json({ message: "Parola nu poate fi identică cu adresa de email." });
  }

  const authModuleService = req.scope.resolve(Modules.AUTH);

  const providerIdentities = await authModuleService.listProviderIdentities({
    entity_id: customer.email,
    provider: "emailpass",
  });

  let providerIdentity = providerIdentities[0];

  // Client creat prin Google (fără identitate emailpass) — o creăm acum, ca
  // adminul să-i poată seta o parolă. Vezi src/lib/ensure-emailpass-identity.ts.
  if (!providerIdentity) {
    try {
      providerIdentity = await ensureEmailpassIdentity(
        authModuleService,
        customer.id,
        customer.email
      );
    } catch (e: any) {
      return res.status(400).json({
        message:
          "Nu s-a putut crea autentificarea prin email/parolă pentru acest client.",
      });
    }
  }

  const passwordHash = (await scryptKdf.kdf(password, HASH_CONFIG)).toString(
    "base64"
  );

  await authModuleService.updateProviderIdentities({
    id: providerIdentity.id,
    provider_metadata: {
      ...(providerIdentity.provider_metadata ?? {}),
      password: passwordHash,
    },
  });

  res.json({ success: true });
};
