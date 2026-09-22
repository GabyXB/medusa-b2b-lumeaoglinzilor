import { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { CONTACT_INFO_HANDLE } from "../../../workflows/contact-info";

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const {
    data: [contact_info],
  } = await query.graph({
    entity: "contact_details",
    fields: [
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
      "updated_at",
    ],
    filters: { handle: CONTACT_INFO_HANDLE, is_published: true },
  });

  if (!contact_info) {
    res.status(404).json({ message: "Contact info not found" });
    return;
  }

  res.json({ contact_info });
};
