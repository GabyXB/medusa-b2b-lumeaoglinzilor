import { Module } from "@medusajs/framework/utils";
import ContactInfoModuleService from "./service";

export const CONTACT_INFO_MODULE = "contactInfo";

export default Module(CONTACT_INFO_MODULE, {
  service: ContactInfoModuleService,
});
