import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const {
    data: [legal_page],
  } = await query.graph({
    entity: "legal_page",
    fields: [
      "handle",
      "title_ro",
      "title_en",
      "content_ro",
      "content_en",
      "updated_at",
    ],
    filters: { handle: req.params.handle, is_published: true },
  });

  if (!legal_page) {
    res.status(404).json({ message: "Legal page not found" });
    return;
  }

  res.json({ legal_page });
};
