import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const query = req.scope.resolve("query")
  const now = new Date()

  const { data: campaigns } = await query.graph({
    entity: "campaign",
    fields: ["id", "name", "description", "starts_at", "ends_at"],
    filters: {
      starts_at: { $lte: now },
      ends_at: { $gte: now },
    },
  })

  return res.json({ campaign: campaigns[0] ?? null })
}
