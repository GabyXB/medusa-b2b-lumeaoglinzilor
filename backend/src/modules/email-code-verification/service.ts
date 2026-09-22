import crypto from "node:crypto";
import { AuthTypes, Context, Logger } from "@medusajs/framework/types";
import { MedusaError } from "@medusajs/framework/utils";

type InjectedDependencies = {
  logger: Logger;
  authVerificationService: any;
};

type EmailCodeVerificationProviderOptions = {
  ttl_seconds?: number;
};

const generateCode = () =>
  crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");

const hashCode = (code: string) =>
  crypto.createHash("sha256").update(code).digest("hex");

class EmailCodeVerificationProvider
  implements AuthTypes.IAuthVerificationProvider
{
  static identifier = "email-code";
  readonly identifier = EmailCodeVerificationProvider.identifier;

  protected logger_: Logger;
  protected authVerificationService_: any;
  protected options_: EmailCodeVerificationProviderOptions;

  constructor(
    { logger, authVerificationService }: InjectedDependencies,
    options: EmailCodeVerificationProviderOptions = {}
  ) {
    this.logger_ = logger;
    this.authVerificationService_ = authVerificationService;
    this.options_ = options;
  }

  async request(
    data: AuthTypes.RequestAuthVerificationDTO,
    sharedContext: Context = {}
  ): Promise<AuthTypes.RequestAuthVerificationResponse> {
    const existing = await this.authVerificationService_.list(
      {
        auth_identity_id: data.auth_identity_id,
        entity_id: data.entity_id,
        entity_type: data.entity_type,
      },
      { take: 1, skip: 0 },
      sharedContext
    );

    if (existing.length && existing[0].verified_at) {
      return existing[0];
    }

    const code = generateCode();
    const codeHash = hashCode(code);
    const requestedAt = new Date();

    let verification;
    if (existing.length) {
      verification = await this.authVerificationService_.update(
        {
          id: existing[0].id,
          code_provider: data.code_provider,
          provider_metadata: { code_hash: codeHash },
          requested_at: requestedAt,
          verified_at: null,
        },
        sharedContext
      );
    } else {
      verification = await this.authVerificationService_.create(
        {
          auth_identity_id: data.auth_identity_id,
          entity_id: data.entity_id,
          entity_type: data.entity_type,
          code_provider: data.code_provider,
          provider_metadata: { code_hash: codeHash },
          requested_at: requestedAt,
          metadata: data.metadata ?? null,
        },
        sharedContext
      );
    }

    return {
      ...verification,
      code,
      expires_at: new Date(requestedAt.getTime() + this.getTtlMs_()),
    };
  }

  async confirm(
    data: AuthTypes.ConfirmAuthVerificationDTO,
    sharedContext: Context = {}
  ): Promise<AuthTypes.ConfirmAuthVerificationResponse> {
    if (!data.code) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Verification code is required"
      );
    }

    const [verification] = await this.authVerificationService_.list(
      { provider_metadata: { code_hash: hashCode(data.code) } },
      {},
      sharedContext
    );

    if (!verification || verification.verified_at) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "Verification code is invalid or already used"
      );
    }

    if (
      data.code_provider &&
      data.code_provider !== verification.code_provider
    ) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        `Verification code does not belong to provider "${data.code_provider}"`
      );
    }

    const expiresAt =
      new Date(verification.requested_at).getTime() + this.getTtlMs_();

    if (expiresAt <= Date.now()) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "Verification code has expired"
      );
    }

    return await this.authVerificationService_.update(
      { id: verification.id, verified_at: new Date() },
      sharedContext
    );
  }

  private getTtlMs_() {
    return (this.options_.ttl_seconds ?? 600) * 1000;
  }
}

export default EmailCodeVerificationProvider;
