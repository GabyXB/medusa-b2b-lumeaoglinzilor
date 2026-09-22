import { Logger, NotificationTypes } from "@medusajs/framework/types";
import {
  AbstractNotificationProviderService,
  MedusaError,
} from "@medusajs/framework/utils";
import nodemailer, { Transporter } from "nodemailer";
import { renderTemplate } from "./templates";

type InjectedDependencies = {
  logger: Logger;
};

type SmtpNotificationServiceOptions = {
  host: string;
  port: number;
  secure?: boolean;
  user: string;
  pass: string;
  from: string;
  fromName?: string;
};

// Conversie html -> text simplu pentru alternativa `text` a emailului
// (nu doar cosmetic: clienții de mail penalizează la spam un email trimis
// doar ca HTML, fără alternativă text).
const htmlToText = (html: string): string =>
  html
    .replace(/<a\s+[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/gis, "$2 ($1)")
    .replace(/<\/(p|div|tr|h[1-6])>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&middot;/g, "-")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

class SmtpNotificationService extends AbstractNotificationProviderService {
  static identifier = "smtp-notifications";

  protected logger_: Logger;
  protected from_: string;
  protected transporter_: Transporter;

  constructor(
    { logger }: InjectedDependencies,
    options: SmtpNotificationServiceOptions
  ) {
    super();

    this.logger_ = logger;
    this.from_ = options.fromName
      ? `"${options.fromName}" <${options.from}>`
      : options.from;
    this.transporter_ = nodemailer.createTransport({
      host: options.host,
      port: options.port,
      secure: options.secure ?? options.port === 465,
      auth: { user: options.user, pass: options.pass },
    });
  }

  async send(
    notification: NotificationTypes.ProviderSendNotificationDTO
  ): Promise<NotificationTypes.ProviderSendNotificationResultsDTO> {
    if (!notification) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "No notification information provided"
      );
    }

    const { subject, html } = renderTemplate(
      notification.template,
      notification.data ?? {}
    );

    // Map Medusa notification attachments (base64 `content`) to Nodemailer's
    // shape. Absent -> undefined, so plain emails behave exactly as before.
    const attachments = notification.attachments?.length
      ? notification.attachments.map((a) => ({
          filename: a.filename,
          content: Buffer.from(a.content, "base64"),
          contentType: a.content_type,
          contentDisposition: a.disposition as
            | "attachment"
            | "inline"
            | undefined,
          cid: a.id,
        }))
      : undefined;

    try {
      await this.transporter_.sendMail({
        from: notification.from?.trim() || this.from_,
        to: notification.to,
        subject,
        html,
        text: htmlToText(html),
        attachments,
      });

      return {};
    } catch (error) {
      this.logger_.error(`Failed to send email via SMTP: ${error.message}`);
      throw new MedusaError(
        MedusaError.Types.UNEXPECTED_STATE,
        `Failed to send email: ${error.message}`
      );
    }
  }
}

export default SmtpNotificationService;
