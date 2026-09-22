import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import { Modules } from "@medusajs/framework/utils";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const authModuleService = req.scope.resolve(Modules.AUTH);

  const verifications = await authModuleService.listAuthVerifications({
    auth_identity_id: req.auth_context.auth_identity_id,
    entity_type: "email",
  });

  // No verification was ever requested for this identity (e.g. accounts created
  // before this feature existed) - treat as verified rather than locking them out.
  const verified =
    verifications.length === 0 || verifications.some((v) => !!v.verified_at);

  res.json({ verified });
};
