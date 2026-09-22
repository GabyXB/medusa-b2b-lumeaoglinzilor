import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";

// Colector Report-Only pentru CSP-ul Admin (A.1, planificare_2.md), trimis de
// nginx prin `report-uri` pe server block-ul `panel.*`. Ruta e in afara
// prefixului `/admin`, deci nu trece prin autentificarea Admin (browserul nu
// trimite Authorization la un report CSP). Doar logheaza - de urmarit ~1
// saptamana pe domeniul real, apoi se elimina directivele nefolosite si se
// trece pe enforce.
export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER);
  logger.warn(`[CSP Report-Only][Admin] ${JSON.stringify(req.body)}`);
  res.status(204).end();
};
