import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import {
  upsertContactInfoWorkflow,
  CONTACT_INFO_HANDLE,
} from "../../../workflows/contact-info";
import { AdminUpdateContactInfoType } from "./validators";

const FIELDS = [
  "id",
  "handle",
  "facebook_url",
  "instagram_url",
  "address",
  "google_maps_url",
  "phone",
  "email",
  "hours_ro",
  "hours_en",
  "intro_ro",
  "intro_en",
  "is_published",
  "updated_at",
];

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const {
    data: [contact_info],
  } = await query.graph({
    entity: "contact_details",
    fields: FIELDS,
    filters: { handle: CONTACT_INFO_HANDLE },
  });

  if (contact_info) {
    res.json({ contact_info });
    return;
  }

  // First-ever load: create the single record with defaults so the Admin
  // form always has something to edit, instead of a blank/404 state.
  const { result } = await upsertContactInfoWorkflow(req.scope).run({
    input: {},
  });

  res.json({ contact_info: result });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<AdminUpdateContactInfoType>,
  res: MedusaResponse
) => {
  const { result } = await upsertContactInfoWorkflow(req.scope).run({
    input: req.validatedBody,
  });

  res.json({ contact_info: result });
};
