import { z } from "@medusajs/framework/zod";
import { cappedFindParams } from "../../utils/capped-find-params";

export type StoreGetFreeShippingPricesParamsType = z.infer<
  typeof StoreGetFreeShippingPricesParams
>;
export const StoreGetFreeShippingPricesParams = cappedFindParams({
  limit: 20,
  offset: 0,
}).merge(
  z
    .object({
      cart_id: z.string(),
    })
    .strict()
);
