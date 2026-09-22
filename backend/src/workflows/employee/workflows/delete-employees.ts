import {
  createWorkflow,
  WorkflowData,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import { deleteEmployeesStep, ensureNotLastAdminStep } from "../steps";

export const deleteEmployeesWorkflow = createWorkflow(
  "delete-employees",
  (input: WorkflowData<string | string[]>): WorkflowResponse<string> => {
    ensureNotLastAdminStep(input);

    deleteEmployeesStep(input);

    return new WorkflowResponse("Company customers deleted");
  }
);
