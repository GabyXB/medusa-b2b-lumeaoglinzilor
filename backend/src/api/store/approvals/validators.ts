import {
  createOperatorMap,
} from "@medusajs/medusa/api/utils/validators";
import { z } from "@medusajs/framework/zod";
import { ApprovalType } from "../../../types/approval";
import { cappedFindParams } from "../../utils/capped-find-params";

export type StoreGetApprovalsType = z.infer<typeof StoreGetApprovals>;
export const StoreGetApprovals = cappedFindParams()
  .merge(
    z.object({
      status: z
        .union([z.string(), z.array(z.string()), createOperatorMap()])
        .optional(),
      type: z
        .union([
          z.nativeEnum(ApprovalType),
          z.array(z.nativeEnum(ApprovalType)),
          createOperatorMap(),
        ])
        .optional(),
    })
  )
  .strict();

export type StoreUpdateApprovalType = z.infer<typeof StoreUpdateApproval>;
export const StoreUpdateApproval = z.object({
  status: z.string(),
});
