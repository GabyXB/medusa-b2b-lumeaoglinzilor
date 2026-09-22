import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import {
  upsertLegalPageStep,
  UpsertLegalPageInput,
} from "../steps/upsert-legal-page";

export const upsertLegalPageWorkflow = createWorkflow(
  "upsert-legal-page",
  function (input: UpsertLegalPageInput) {
    return new WorkflowResponse(upsertLegalPageStep(input));
  }
);
