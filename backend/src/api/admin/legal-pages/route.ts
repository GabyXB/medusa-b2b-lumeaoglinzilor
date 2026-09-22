import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const { data: legal_pages } = await query.graph({
    entity: "legal_page",
    fields: [
      "id",
      "handle",
      "title_ro",
      "title_en",
      "content_ro",
      "content_en",
      "is_published",
      "updated_at",
    ],
  });

  legal_pages.sort((a, b) => a.handle.localeCompare(b.handle));

  res.json({ legal_pages });
};
