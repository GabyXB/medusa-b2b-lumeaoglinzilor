import { MiddlewareRoute, validateAndTransformQuery } from "@medusajs/framework/http";
import { z } from "@medusajs/framework/zod";

export const GetColeteOnlineCitiesSchema = z.object({
  county: z.string().min(1),
  q: z.string().min(2),
});
export type GetColeteOnlineCitiesSchema = z.infer<typeof GetColeteOnlineCitiesSchema>;

export const storeColeteOnlineMiddlewares: MiddlewareRoute[] = [
  {
    matcher: "/store/colete-online/cities",
    method: "GET",
    middlewares: [validateAndTransformQuery(GetColeteOnlineCitiesSchema, {})],
  },
];
