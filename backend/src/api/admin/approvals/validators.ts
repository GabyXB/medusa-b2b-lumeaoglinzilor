import {
  createOperatorMap,
} from "@medusajs/medusa/api/utils/validators";
import { z } from "@medusajs/framework/zod";
import { cappedFindParams } from "../../utils/capped-find-params";

export type AdminGetApprovalsType = z.infer<typeof AdminGetApprovals>;
export const AdminGetApprovals = cappedFindParams()
  .merge(
    z.object({
      status: z
        .union([z.string(), z.array(z.string()), createOperatorMap()])
        .optional(),
    })
  )
  .strict();

export type AdminUpdateApprovalType = z.infer<typeof AdminUpdateApproval>;
export const AdminUpdateApproval = z.object({
  status: z.string(),
});
