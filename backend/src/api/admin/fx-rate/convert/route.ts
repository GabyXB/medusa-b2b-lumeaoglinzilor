import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { FX_RATE_MODULE } from "../../../../modules/fx-rate";
import type FxRateService from "../../../../modules/fx-rate/service";
import {
  AUTO_PRICE_CURRENCIES,
  type AutoPriceCurrency,
} from "../../../../modules/fx-rate/currencies";
import { AdminFxRateConvert } from "../validators";

/**
 * GET /admin/fx-rate/convert?from=ron&amount=123.45
 * → { from, amount, results: { ron, eur, usd } }
 *
 * `results` conține și moneda sursă (rotunjită la fel), pentru consistență;
 * butonul din UI nu suprascrie inputul sursă.
 */
export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER);

  const parsed = AdminFxRateConvert.safeParse(req.query);
  if (!parsed.success) {
    logger.warn(
      `[fx-rate/convert] parametri invalizi: ${JSON.stringify(req.query)} — ${JSON.stringify(
        parsed.error.flatten().fieldErrors
      )}`
    );
    res.status(400).json({
      message: "Parametri invalizi pentru conversie",
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const { from, amount } = parsed.data;
  const fxRate = req.scope.resolve<FxRateService>(FX_RATE_MODULE);

  try {
    const entries = await Promise.all(
      AUTO_PRICE_CURRENCIES.map(async (to) => {
        const converted = await fxRate.convert(
          amount,
          from as AutoPriceCurrency,
          to
        );
        return [to, converted] as const;
      })
    );

    res.json({
      from,
      amount,
      results: Object.fromEntries(entries) as Record<AutoPriceCurrency, number>,
    });
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e);
    logger.error(
      `[fx-rate/convert] conversie eșuată (from=${from}, amount=${amount}): ${detail}`
    );
    // Curs BNR indisponibil / monedă fără curs. Detaliul e logat mai sus,
    // nu se trimite la client (securitate §6.7).
    res.status(502).json({
      message: "Curs BNR indisponibil. Încearcă din nou mai târziu.",
    });
  }
};
