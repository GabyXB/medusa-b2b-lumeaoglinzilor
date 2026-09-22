import { MedusaService } from "@medusajs/framework/utils";
import { ContactDetails } from "./models";

class ContactInfoModuleService extends MedusaService({
  ContactDetails,
}) {}

export default ContactInfoModuleService;
