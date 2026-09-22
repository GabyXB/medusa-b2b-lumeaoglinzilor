import { authenticate, validateAndTransformBody } from "@medusajs/framework";
import { MiddlewareRoute } from "@medusajs/medusa";
import { AdminUpdateLegalPage } from "./validators";

export const adminLegalPagesMiddlewares: MiddlewareRoute[] = [
  {
    method: "ALL",
    matcher: "/admin/legal-pages*",
    middlewares: [authenticate("user", ["session", "bearer"])],
  },
  {
    method: ["POST"],
    matcher: "/admin/legal-pages/:handle",
    middlewares: [validateAndTransformBody(AdminUpdateLegalPage)],
  },
];
