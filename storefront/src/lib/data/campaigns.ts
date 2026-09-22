"use server"

import { sdk } from "@/lib/config"
import { getCacheOptions } from "./cookies"

export type StoreCampaign = {
  id: string
  name: string
  description: string | null
  starts_at: string | null
  ends_at: string | null
}

export const getActiveCampaign =
  async (): Promise<StoreCampaign | null> => {
    const next = {
      ...(await getCacheOptions("campaigns")),
    }

    return sdk.client
      .fetch<{ campaign: StoreCampaign | null }>("/store/campaigns/active", {
        method: "GET",
        next,
      })
      .then(({ campaign }) => campaign)
      .catch(() => null)
  }
