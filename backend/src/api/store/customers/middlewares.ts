import { authenticate } from "@medusajs/framework";
import { MiddlewareRoute } from "@medusajs/medusa";

export const storeCustomersMiddlewares: MiddlewareRoute[] = [
  {
    method: ["GET"],
    matcher: "/store/customers/me/verification-status",
    middlewares: [authenticate("customer", ["session", "bearer"])],
  },
  {
    method: ["DELETE"],
    matcher: "/store/customers/me",
    middlewares: [authenticate("customer", ["session", "bearer"])],
  },
  {
    // Called right after a Google OAuth callback: the bearer token belongs to a
    // Google auth identity that may not yet be tied to a customer.
    method: ["POST"],
    matcher: "/store/customers/google-link",
    middlewares: [
      authenticate("customer", ["bearer"], { allowUnregistered: true }),
    ],
  },
];
