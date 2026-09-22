import {
  AuthenticatedMedusaRequest,
  MedusaNextFunction,
  MedusaResponse,
} from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";

/**
 * Autorizare obiect pentru `/store/quotes/:id*` (securitate §5.4 / planificare Faza 3.1).
 *
 * `GET /store/quotes/:id` scopa deja inline pe `customer_id`, dar rutele
 * `:id/{accept,reject,messages,preview}` încărcau oferta doar după `id` — orice
 * client autentificat putea accepta (→ forța draft order-ul altcuiva în comandă),
 * respinge, comenta sau previzualiza oferta oricui.
 *
 * Middleware fail-closed: oferta din `:id` trebuie să aibă `customer_id` == actorul
 * autentificat. Orice caz nedeterminat → 403.
 */
export const ensureQuoteOwner = () => {
  return async (
    req: AuthenticatedMedusaRequest,
    res: MedusaResponse,
    next: MedusaNextFunction
  ) => {
    try {
      const actorId = req.auth_context?.actor_id;
      const quoteId = req.params?.id;
      if (!actorId || !quoteId) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
      const {
        data: [quote],
      } = await query.graph({
        entity: "quote",
        fields: ["id"],
        filters: { id: quoteId, customer_id: actorId },
      });

      if (!quote) {
        return res.status(403).json({ message: "Forbidden" });
      }
      return next();
    } catch (e) {
      try {
        req.scope
          .resolve(ContainerRegistrationKeys.LOGGER)
          .error("[ensureQuoteOwner] eroare de autorizare", e as Error);
      } catch {
        // logger indisponibil — tot 403
      }
      return res.status(403).json({ message: "Forbidden" });
    }
  };
};
