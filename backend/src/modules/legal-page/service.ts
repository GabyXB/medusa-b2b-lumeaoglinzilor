import { MedusaService } from "@medusajs/framework/utils";
import { LegalPage } from "./models";

class LegalPageModuleService extends MedusaService({
  LegalPage,
}) {}

export default LegalPageModuleService;
