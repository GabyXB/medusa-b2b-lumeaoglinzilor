import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import { Modules } from "@medusajs/framework/utils";
import { createCustomerAccountWorkflow } from "@medusajs/core-flows";
import { ensureEmailpassIdentity } from "../../../../lib/ensure-emailpass-identity";

/**
 * Called by the storefront right after a Google OAuth callback, with the Google
 * bearer token. Turns the freshly authenticated Google identity into a usable
 * Medusa customer:
 *
 *  - if a customer already exists with the (Google-verified) email → links this
 *    auth identity to that customer, so "log in with Google" lands on the same
 *    account as email/password;
 *  - otherwise → creates a new customer bound to this auth identity.
 *
 * Either way, ensures an `emailpass` provider identity exists for the email so
 * the admin "set password" / "send reset" flows keep working for Google users.
 */
export const POST = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const authModuleService: any = req.scope.resolve(Modules.AUTH);
  const customerModuleService: any = req.scope.resolve(Modules.CUSTOMER);

  const authIdentityId = req.auth_context?.auth_identity_id;
  if (!authIdentityId) {
    return res.status(401).json({ message: "Not authenticated." });
  }

  const [googleIdentity] = await authModuleService.listProviderIdentities({
    auth_identity_id: authIdentityId,
    provider: "google",
  });

  if (!googleIdentity) {
    return res
      .status(400)
      .json({ message: "This session is not a Google login." });
  }

  const meta = (googleIdentity.user_metadata ?? {}) as Record<string, string>;
  const email = (meta.email ?? "").trim().toLowerCase();
  if (!email) {
    return res
      .status(400)
      .json({ message: "Google did not provide an email address." });
  }

  const firstName =
    meta.given_name || meta.name?.split(" ")[0] || email.split("@")[0];
  const lastName =
    meta.family_name || meta.name?.split(" ").slice(1).join(" ") || "-";

  let customerId: string | undefined = req.auth_context?.actor_id || undefined;
  let created = false;
  let linked = false;

  if (!customerId) {
    const existing = await customerModuleService.listCustomers({ email });
    const withAccount = existing.find((c: any) => c.has_account);

    if (withAccount) {
      const authIdentity = await authModuleService.retrieveAuthIdentity(
        authIdentityId
      );
      await authModuleService.updateAuthIdentities({
        id: authIdentityId,
        app_metadata: {
          ...(authIdentity.app_metadata ?? {}),
          customer_id: withAccount.id,
        },
      });
      customerId = withAccount.id;
      linked = true;
    } else {
      const { result } = await createCustomerAccountWorkflow(req.scope).run({
        input: {
          authIdentityId,
          customerData: {
            email,
            first_name: firstName,
            last_name: lastName,
          },
        },
      });
      customerId = result.id;
      created = true;
    }
  }

  try {
    await ensureEmailpassIdentity(authModuleService, customerId!, email);
  } catch (e: any) {
    req.scope
      .resolve("logger")
      .warn(`google-link: could not ensure emailpass identity: ${e.message}`);
  }

  res.json({ customer_id: customerId, created, linked });
};
