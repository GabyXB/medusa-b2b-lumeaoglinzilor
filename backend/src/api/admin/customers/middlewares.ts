import { authenticate, validateAndTransformBody } from "@medusajs/framework";
import { MiddlewareRoute } from "@medusajs/medusa";
import {
  AdminSetCustomerPassword,
  AdminChangeCustomerEmail,
} from "./validators";

/**
 * Rutele custom `/admin/customers/:id/{set-password,change-email,send-reset-password}`
 * (widget „Cont client"). Core Medusa autentifică deja `/admin/*`, dar îl punem
 * explicit aici + adăugăm validarea de body (Faza 3.3).
 *
 * Gate de rol: Medusa v2 core nu are RBAC pentru useri admin — orice user admin
 * are acces total. Acceptabil cât timp există un singur cont super-admin; de
 * reevaluat înainte de al 2-lea cont admin (vezi `planificare.md` §3.3).
 */
export const adminCustomersMiddlewares: MiddlewareRoute[] = [
  {
    method: "ALL",
    matcher: "/admin/customers/:id/set-password",
    middlewares: [authenticate("user", ["session", "bearer"])],
  },
  {
    method: "ALL",
    matcher: "/admin/customers/:id/change-email",
    middlewares: [authenticate("user", ["session", "bearer"])],
  },
  {
    method: "ALL",
    matcher: "/admin/customers/:id/send-reset-password",
    middlewares: [authenticate("user", ["session", "bearer"])],
  },
  {
    method: ["POST"],
    matcher: "/admin/customers/:id/set-password",
    middlewares: [validateAndTransformBody(AdminSetCustomerPassword)],
  },
  {
    method: ["POST"],
    matcher: "/admin/customers/:id/change-email",
    middlewares: [validateAndTransformBody(AdminChangeCustomerEmail)],
  },
];
