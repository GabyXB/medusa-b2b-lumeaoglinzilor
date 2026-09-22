import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { IApiKeyModuleService } from '@medusajs/framework/types';
import { ContainerRegistrationKeys, Modules } from '@medusajs/framework/utils';

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  try {
    const apiKeyModuleService: IApiKeyModuleService = req.scope.resolve(Modules.API_KEY);
    const apiKeys = await apiKeyModuleService.listApiKeys();
    const defaultApiKey =
      apiKeys.find(
        (apiKey) => apiKey.title === "Default Publishable API Key"
      ) ??
      apiKeys.find((apiKey) => apiKey.title === "Webshop") ??
      apiKeys.find((apiKey) => apiKey.type === "publishable");
    if (!defaultApiKey) {
      res.json({});
    } else {
      res.json({ publishableApiKey: defaultApiKey.token });
    }
  } catch (error) {
    // Rută publică neautentificată — nu returna `error.message` brut (securitate
    // §6.7, bug B3). Detaliul se loghează intern.
    req.scope
      .resolve(ContainerRegistrationKeys.LOGGER)
      .error("[key-exchange] nu s-a putut citi publishable key", error as Error);
    res.status(500).json({ message: "Internal server error" });
  }
}
