import { MedusaContainer } from "@medusajs/framework";
import { ModuleProvider, Modules } from "@medusajs/framework/utils";
import { ICacheService, Logger } from "@medusajs/framework/types";
import { ColeteOnlineClient } from "./client";
import { ColeteOnlineFulfillmentService } from "./fulfillment-service";

export * from "./client";

/**
 * Used by the store proxy routes (src/api/store/colete-online/*), which run
 * inside a request-scoped container that does have Modules.CACHE - the
 * fulfillment provider below builds its own ColeteOnlineClient instead,
 * since provider constructors only receive { logger }.
 */
export const createColeteOnlineClient = (container: MedusaContainer): ColeteOnlineClient => {
  return new ColeteOnlineClient({
    cache: container.resolve<ICacheService>(Modules.CACHE),
    logger: container.resolve<Logger>("logger"),
  });
};

export default ModuleProvider(Modules.FULFILLMENT, {
  services: [ColeteOnlineFulfillmentService],
});
