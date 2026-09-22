import { authenticate, validateAndTransformQuery } from "@medusajs/framework";
import { MiddlewareRoute } from "@medusajs/medusa";
import { StoreGetFreeShippingPricesParams } from "./validators";

export const storeFreeShippingMiddlewares: MiddlewareRoute[] = [
  {
    method: ["GET"],
    matcher: "/store/free-shipping/prices",
    middlewares: [
      // Nudge-ul de transport gratuit merge și pentru vizitatori neautentificați
      // (coș de guest), deci `allowUnauthenticated`. Când există totuși un client
      // logat, ruta verifică în plus că `cart_id` e chiar coșul lui (Faza 3.4 —
      // altfel se putea afla `item_total` al oricărui coș pasând un `cart_id`).
      authenticate("customer", ["session", "bearer"], {
        allowUnauthenticated: true,
      }),
      validateAndTransformQuery(StoreGetFreeShippingPricesParams, {
        defaultLimit: 20,
        isList: true,
      }),
    ],
  },
];
