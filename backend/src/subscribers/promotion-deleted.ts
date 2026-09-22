import { SubscriberArgs, type SubscriberConfig } from "@medusajs/framework";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";

/**
 * Medusa's `deletePromotionsWorkflow` soft-deletes the promotion but never
 * cleans up the `cart_promotion` module link — carts that had the promotion
 * applied are left with a dangling link, which resolves to `null` in
 * `cart.promotions` and crashes the storefront (see task notes 2026-09-09).
 * This subscriber dismisses those orphaned links whenever a promotion is
 * deleted, so the problem doesn't recur going forward.
 *
 * The `cart_promotion` link entity is queried directly via `query.graph`
 * (it's its own queryable pseudo-module, so filtering by `promotion_id` on
 * it isn't a cross-module filter) to find affected carts, then each pair is
 * dismissed through the `link` service using the same two-sided shape
 * Medusa core uses in `dismissRemoteLinkStep`.
 */
export default async function handlePromotionDeleted({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const logger = container.resolve("logger");
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const link = container.resolve(ContainerRegistrationKeys.LINK);

  try {
    const { data: cartPromotionLinks } = await query.graph({
      entity: "cart_promotion",
      fields: ["cart_id", "promotion_id"],
      filters: { promotion_id: data.id },
    });

    if (!cartPromotionLinks.length) {
      return;
    }

    await link.dismiss(
      cartPromotionLinks.map((l) => ({
        [Modules.CART]: { cart_id: l.cart_id },
        [Modules.PROMOTION]: { promotion_id: l.promotion_id },
      }))
    );

    logger.info(
      `Cleaned up ${cartPromotionLinks.length} cart_promotion link(s) for deleted promotion ${data.id}`
    );
  } catch (error) {
    logger.error(
      `Failed to clean up cart links for deleted promotion ${data.id}: ${error.message}`
    );
  }
}

export const config: SubscriberConfig = {
  event: "promotion.deleted",
};
