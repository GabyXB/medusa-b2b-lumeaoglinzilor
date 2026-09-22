import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ROMANIAN_COUNTIES } from "../../../../lib/romanian-counties";

// Static data, no external call and no auth needed - see romanian-counties.ts.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  return res.json({ counties: ROMANIAN_COUNTIES });
}
