import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import {
  upsertContactInfoStep,
  UpsertContactInfoInput,
} from "../steps/upsert-contact-info";

export const upsertContactInfoWorkflow = createWorkflow(
  "upsert-contact-info",
  function (input: UpsertContactInfoInput) {
    return new WorkflowResponse(upsertContactInfoStep(input));
  }
);
