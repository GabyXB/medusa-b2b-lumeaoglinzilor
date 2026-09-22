import { z } from "@medusajs/framework/zod";
import { PASSWORD_ERROR_RO, isValidPassword } from "../../../lib/password-policy";

/**
 * Validare pentru acțiunile de cont client din Admin (widget „Cont client").
 * Faza 3.3 / B4 + B5 — înainte, `set-password` cerea doar `length >= 8` și
 * `change-email` doar `typeof === "string"`.
 *
 * Regula de parolă e aceeași peste tot în proiect (min 8 + o cifră, vezi
 * `src/lib/password-policy.ts`) — nu mai e mai strictă doar aici.
 */

export type AdminSetCustomerPasswordType = z.infer<
  typeof AdminSetCustomerPassword
>;
export const AdminSetCustomerPassword = z
  .object({
    password: z
      .string()
      .max(200, "Parola este prea lungă.")
      .refine(isValidPassword, PASSWORD_ERROR_RO),
  })
  .strict();

export type AdminChangeCustomerEmailType = z.infer<
  typeof AdminChangeCustomerEmail
>;
export const AdminChangeCustomerEmail = z
  .object({
    email: z
      .string()
      .email("Introduceți o adresă de email validă.")
      .transform((v) => v.trim().toLowerCase()),
  })
  .strict();
