import { MiddlewareRoute } from "@medusajs/medusa";
import { ensureCustomerTokenNotRevoked } from "../middlewares/revoked-customer-token";
import { storeApprovalsMiddlewares } from "./approvals/middlewares";
import { storeCartsMiddlewares } from "./carts/middlewares";
import { storeColeteOnlineMiddlewares } from "./colete-online/middlewares";
import { storeCompaniesMiddlewares } from "./companies/middlewares";
import { storeCustomersMiddlewares } from "./customers/middlewares";
import { storeFreeShippingMiddlewares } from "./free-shipping/middlewares";
import { storeOrdersMiddlewares } from "./orders/middlewares";
import { storeQuotesMiddlewares } from "./quotes/middlewares";

export const storeMiddlewares: MiddlewareRoute[] = [
  {
    matcher: "/store/*",
    middlewares: [ensureCustomerTokenNotRevoked()],
  },
  ...storeCartsMiddlewares,
  ...storeCompaniesMiddlewares,
  ...storeColeteOnlineMiddlewares,
  ...storeQuotesMiddlewares,
  ...storeFreeShippingMiddlewares,
  ...storeOrdersMiddlewares,
  ...storeApprovalsMiddlewares,
  ...storeCustomersMiddlewares,
];
