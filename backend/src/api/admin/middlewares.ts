import { MiddlewareRoute } from "@medusajs/medusa";
import { adminCompaniesMiddlewares } from "./companies/middlewares";
import { adminQuotesMiddlewares } from "./quotes/middlewares";
import { adminApprovalsMiddlewares } from "./approvals/middlewares";
import { adminLegalPagesMiddlewares } from "./legal-pages/middlewares";
import { adminContactInfoMiddlewares } from "./contact-info/middlewares";
import { adminCustomersMiddlewares } from "./customers/middlewares";
import { ensureTokenNotRevoked } from "../middlewares/revoked-admin-token";
import { revokeTokenOnUserDelete } from "../middlewares/revoke-token-on-user-delete";

export const adminMiddlewares: MiddlewareRoute[] = [
  {
    matcher: "/admin/*",
    middlewares: [ensureTokenNotRevoked()],
  },
  {
    matcher: "/admin/users/:id",
    methods: ["DELETE"],
    middlewares: [revokeTokenOnUserDelete()],
  },
  ...adminCompaniesMiddlewares,
  ...adminQuotesMiddlewares,
  ...adminApprovalsMiddlewares,
  ...adminLegalPagesMiddlewares,
  ...adminContactInfoMiddlewares,
  ...adminCustomersMiddlewares,
];
