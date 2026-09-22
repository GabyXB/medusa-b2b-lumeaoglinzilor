import { listShippingOptionsForCartWorkflow } from "@medusajs/core-flows";
import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import { RemoteQueryFunction } from "@medusajs/framework/types";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { StoreFreeShippingPrice } from "../../../../types/shipping-options";
import { computeShippingOptionTargets } from "../utils";
import { StoreGetFreeShippingPricesParamsType } from "../validators";

export const GET = async (
  req: AuthenticatedMedusaRequest<{}, StoreGetFreeShippingPricesParamsType>,
  res: MedusaResponse<{
    prices: StoreFreeShippingPrice[];
  }>
) => {
  const { cart_id } = req.filterableFields;
  const listShippingOptionsWorkflow = listShippingOptionsForCartWorkflow(
    req.scope
  );
  const query = req.scope.resolve<RemoteQueryFunction>(
    ContainerRegistrationKeys.QUERY
  );

  const {
    data: [cart],
  } = await query.graph(
    {
      entity: "cart",
      fields: ["currency_code", "item_total", "customer_id"],
      filters: { id: cart_id },
    },
    { throwIfKeyNotFound: true }
  );

  // Faza 3.4 — un coș revendicat de un client (`customer_id` setat) poate fi
  // interogat DOAR de acel client. Coșurile de guest (fără `customer_id`) rămân
  // deschise, ca nudge-ul „transport gratuit" să meargă și pentru vizitatori.
  // Fără asta, oricine cu un `cart_id` putea afla `item_total` al acelui coș.
  const actorCustomerId =
    (req.auth_context?.app_metadata?.customer_id as string | undefined) ??
    req.auth_context?.actor_id;
  if (cart.customer_id && cart.customer_id !== actorCustomerId) {
    return res.status(403).json({ prices: [] } as any);
  }

  const { result: shippingOptions } = await listShippingOptionsWorkflow.run({
    input: { cart_id, is_return: false },
  });

  // Return any valid free shipping prices that can be found for the cart
  const freeShippingPrices = shippingOptions
    .map((shippingOption) => {
      const calculatedPrice = shippingOption.calculated_price;

      if (!calculatedPrice) {
        return;
      }

      // Get all prices that are:
      // 1. Currency code is same as the cart's
      // 2. Have a rule that is set on item_total
      const validCurrencyPrices = shippingOption.prices.filter(
        (price) =>
          price.currency_code === cart.currency_code &&
          (price.price_rules || []).some(
            (priceRule) => priceRule.attribute === "item_total"
          ) &&
          price.amount === 0
      );

      return validCurrencyPrices.map((price) => {
        return {
          ...price,
          shipping_option_id: shippingOption.id,
          ...computeShippingOptionTargets(cart as any, price),
        };
      });
    })
    .flat(1)
    .filter(Boolean);

  res.json({ prices: freeShippingPrices });
};
