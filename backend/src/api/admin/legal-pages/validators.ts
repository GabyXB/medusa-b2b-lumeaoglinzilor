import { z } from "@medusajs/framework/zod";

export type AdminUpdateLegalPageType = z.infer<typeof AdminUpdateLegalPage>;
export const AdminUpdateLegalPage = z.object({
  title_ro: z.string().optional(),
  title_en: z.string().optional(),
  content_ro: z.string().optional(),
  content_en: z.string().optional(),
  is_published: z.boolean().optional(),
});
