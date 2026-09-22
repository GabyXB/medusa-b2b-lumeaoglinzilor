import { ExecArgs } from "@medusajs/framework/types";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";

/**
 * roadmap.md Faza 1 follow-up: existing demo products only have eur/usd
 * prices - a România (ron) region visitor would see 0. Adds a ron price to
 * every variant, matching its eur amount (same non-converted-amount
 * convention the seed script already uses between eur and usd). Idempotent.
 */
export default async function addRonPrices({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const pricingModuleService = container.resolve(Modules.PRICING);

  const { data: variants } = (await query.graph({
    entity: "variant",
    fields: ["id", "title", "price_set.id", "prices.currency_code", "prices.amount"],
  })) as {
    data: {
      price_set?: { id: string };
      prices?: { currency_code: string; amount: number }[];
    }[];
  };

  let added = 0;
  let skipped = 0;

  for (const variant of variants) {
    const priceSetId = variant.price_set?.id;
    const hasRon = variant.prices?.some((p) => p?.currency_code === "ron");
    const eurPrice = variant.prices?.find((p) => p?.currency_code === "eur");

    if (!priceSetId || hasRon || !eurPrice) {
      skipped++;
      continue;
    }

    await pricingModuleService.addPrices({
      priceSetId,
      prices: [{ currency_code: "ron", amount: eurPrice.amount }],
    });
    added++;
  }

  logger.info(`Added ron price to ${added} variant(s), skipped ${skipped} (already had ron or no eur price to copy).`);
}
