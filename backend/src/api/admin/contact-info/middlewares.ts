import { authenticate, validateAndTransformBody } from "@medusajs/framework";
import { MiddlewareRoute } from "@medusajs/medusa";
import { AdminUpdateContactInfo } from "./validators";

export const adminContactInfoMiddlewares: MiddlewareRoute[] = [
  {
    method: "ALL",
    matcher: "/admin/contact-info*",
    middlewares: [authenticate("user", ["session", "bearer"])],
  },
  {
    method: ["POST"],
    matcher: "/admin/contact-info",
    middlewares: [validateAndTransformBody(AdminUpdateContactInfo)],
  },
];
