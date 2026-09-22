import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ICacheService } from "@medusajs/framework/types";
import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
} from "@medusajs/framework/utils";
import { createColeteOnlineClient } from "../../../../modules/colete-online";
import { GetColeteOnlineCitiesSchema } from "../middlewares";

const CACHE_TTL_SECONDS = 60 * 60 * 24; // county/city data changes rarely

export async function GET(
  req: MedusaRequest<unknown, GetColeteOnlineCitiesSchema>,
  res: MedusaResponse
) {
  const { county, q } = req.validatedQuery;

  const cache = req.scope.resolve<ICacheService>(Modules.CACHE);
  const cacheKey = `colete-online:cities:${county}:${q}`.toLowerCase();

  const cached = await cache.get(cacheKey);
  if (cached) {
    return res.json({ cities: cached });
  }

  const client = createColeteOnlineClient(req.scope);

  let cities;
  try {
    cities = await client.searchCity(county, q);
  } catch (error) {
    // Rută publică — nu expune textul erorii de la API-ul extern (securitate §6.7).
    req.scope
      .resolve(ContainerRegistrationKeys.LOGGER)
      .error(
        `[colete-online/cities] căutare oraș eșuată (county="${county}", q="${q}")`,
        error as Error
      );
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      "Serviciul de localități este temporar indisponibil. Încearcă din nou."
    );
  }

  await cache.set(cacheKey, cities, CACHE_TTL_SECONDS);

  return res.json({ cities });
}
