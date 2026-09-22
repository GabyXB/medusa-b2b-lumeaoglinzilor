/**
 * Ensures a customer has an `emailpass` provider identity (keyed by their email),
 * attached to their auth identity.
 *
 * A customer who signed up with Google has only a `google` provider identity, so
 * the admin "set password" / "send reset password" flows and the storefront
 * password-reset flow have nothing to act on. This creates a password-less
 * `emailpass` identity on demand so those flows work; the password itself is set
 * later by whichever flow called this.
 *
 * Returns the existing or newly created provider identity. No-op (returns the
 * existing one) when an `emailpass` identity for that email already exists.
 *
 * @param authModuleService - the resolved `Modules.AUTH` service
 */
export async function ensureEmailpassIdentity(
  authModuleService: any,
  customerId: string,
  email: string
): Promise<any> {
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await authModuleService.listProviderIdentities({
    entity_id: normalizedEmail,
    provider: "emailpass",
  });

  if (existing[0]) {
    return existing[0];
  }

  const authIdentities = await authModuleService.listAuthIdentities({
    app_metadata: { customer_id: customerId },
  });

  if (!authIdentities[0]) {
    throw new Error(
      `No auth identity found for customer ${customerId}; cannot create emailpass identity.`
    );
  }

  return authModuleService.createProviderIdentities({
    provider: "emailpass",
    entity_id: normalizedEmail,
    auth_identity_id: authIdentities[0].id,
    provider_metadata: {},
  });
}
