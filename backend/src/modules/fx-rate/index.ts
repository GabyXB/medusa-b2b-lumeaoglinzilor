import { Module } from "@medusajs/framework/utils";
import FxRateService from "./service";

export const FX_RATE_MODULE = "fx_rate";

export default Module(FX_RATE_MODULE, {
  service: FxRateService,
});
