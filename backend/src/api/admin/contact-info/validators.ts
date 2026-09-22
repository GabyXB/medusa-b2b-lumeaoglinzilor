import { z } from "@medusajs/framework/zod";

export type AdminUpdateContactInfoType = z.infer<typeof AdminUpdateContactInfo>;
export const AdminUpdateContactInfo = z.object({
  facebook_url: z.string().optional(),
  instagram_url: z.string().optional(),
  address: z.string().optional(),
  google_maps_url: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  hours_ro: z.string().optional(),
  hours_en: z.string().optional(),
  intro_ro: z.string().optional(),
  intro_en: z.string().optional(),
  is_published: z.boolean().optional(),
});
