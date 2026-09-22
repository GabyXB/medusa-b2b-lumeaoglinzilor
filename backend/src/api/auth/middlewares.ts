import { validateAndTransformBody } from "@medusajs/framework";
import { MiddlewareRoute } from "@medusajs/medusa";
import { z } from "@medusajs/framework/zod";
import { PASSWORD_ERROR_RO, isValidPassword } from "../../lib/password-policy";

/**
 * Impune regula unică de parolă (min 8 + o cifră) pe rutele CORE Medusa de
 * register / reset-parolă (emailpass), care altfel nu validează parola deloc
 * pe server (`register`) sau doar verifică tokenul, nu conținutul parolei
 * (`update`, folosit de pagina de reset cu token).
 *
 * Nu suprascriem providerul `emailpass` (Medusa hardcodează `emailpass` ca
 * prim provider injectat — vezi issue medusajs/medusa#8542, override-ul nu
 * funcționează fiabil). În schimb, atașăm `validateAndTransformBody` direct pe
 * matcher-ul rutelor core prin `defineMiddlewares` — pattern documentat oficial
 * (middleware-urile de proiect rulează înaintea handler-ului core, indiferent
 * dacă acesta are deja propria validare).
 *
 * Doar `actor_type = customer` — userii admin nu se auto-înregistrează (creați
 * prin CLI), deci nu are sens să restrângem `/auth/user/emailpass/*`.
 *
 * Notă: `zodValidator` (framework) forțează `.strict()` pe orice schemă
 * validată aici, indiferent cum e declarată — deci schema trebuie să includă
 * explicit *toate* câmpurile din body (altfel „Unrecognized fields"). Folosim
 * `.refine()` (nu `.min()+.regex()`) pentru parolă, ca mesajul RO custom să
 * apară mereu — formatorul de erori al framework-ului își construiește singur
 * textul pentru `too_small`, ignorând mesajul dat la `.min()`.
 */
const passwordSchema = z.string().refine(isValidPassword, PASSWORD_ERROR_RO);

const RegisterEmailpassBody = z.object({
  email: z.string(),
  password: passwordSchema,
});

const UpdateEmailpassBody = z.object({
  password: passwordSchema,
});

export const authPasswordMiddlewares: MiddlewareRoute[] = [
  {
    method: ["POST"],
    matcher: "/auth/customer/emailpass/register",
    middlewares: [validateAndTransformBody(RegisterEmailpassBody)],
  },
  {
    method: ["POST"],
    matcher: "/auth/customer/emailpass/update",
    middlewares: [validateAndTransformBody(UpdateEmailpassBody)],
  },
];
