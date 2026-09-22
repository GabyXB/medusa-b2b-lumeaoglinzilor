import { ExecArgs } from "@medusajs/framework/types";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";

/**
 * One-off fixer for the incident on 2026-09-09: a promotion/campaign was
 * deleted in Admin before the `promotion-deleted` subscriber existed
 * (see src/subscribers/promotion-deleted.ts), leaving `cart_promotion`
 * link rows pointing at promotions that no longer exist. Those orphaned
 * links resolve to `null` in `cart.promotions` on the storefront and crash
 * it. Run once, then this script can be deleted:
 *
 *   npx medusa exec ./src/scripts/cleanup-orphaned-cart-promotions.ts
 */
export default async function cleanupOrphanedCartPromotions({
  container,
}: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const link = container.resolve(ContainerRegistrationKeys.LINK);
  const promotionModuleService = container.resolve(Modules.PROMOTION);

  const { data: cartPromotionLinks } = await query.graph({
    entity: "cart_promotion",
    fields: ["cart_id", "promotion_id"],
  });

  if (!cartPromotionLinks.length) {
    logger.info("Niciun link cart_promotion existent.");
    return;
  }

  const promotionIds = [
    ...new Set(cartPromotionLinks.map((l) => l.promotion_id)),
  ];
  const livePromotions = await promotionModuleService.listPromotions({
    id: promotionIds,
  });
  const liveIds = new Set(livePromotions.map((p) => p.id));

  const orphaned = cartPromotionLinks.filter(
    (l) => !liveIds.has(l.promotion_id)
  );

  if (!orphaned.length) {
    logger.info("Niciun link cart_promotion orfan găsit.");
    return;
  }

  await link.dismiss(
    orphaned.map((l) => ({
      [Modules.CART]: { cart_id: l.cart_id },
      [Modules.PROMOTION]: { promotion_id: l.promotion_id },
    }))
  );

  logger.info(
    `Șterse ${orphaned.length} link-uri cart_promotion orfane (promoții șterse: ${[
      ...new Set(orphaned.map((l) => l.promotion_id)),
    ].join(", ")}).`
  );
}
