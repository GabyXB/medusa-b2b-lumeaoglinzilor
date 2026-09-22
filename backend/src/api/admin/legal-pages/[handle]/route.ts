import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { upsertLegalPageWorkflow } from "../../../../workflows/legal-page";
import { AdminUpdateLegalPageType } from "../validators";

const FIELDS = [
  "id",
  "handle",
  "title_ro",
  "title_en",
  "content_ro",
  "content_en",
  "is_published",
  "updated_at",
];

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const {
    data: [legal_page],
  } = await query.graph({
    entity: "legal_page",
    fields: FIELDS,
    filters: { handle: req.params.handle },
  });

  if (!legal_page) {
    res.status(404).json({ message: "Legal page not found" });
    return;
  }

  res.json({ legal_page });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<AdminUpdateLegalPageType>,
  res: MedusaResponse
) => {
  const { result } = await upsertLegalPageWorkflow(req.scope).run({
    input: {
      handle: req.params.handle,
      ...req.validatedBody,
    },
  });

  res.json({ legal_page: result });
};
