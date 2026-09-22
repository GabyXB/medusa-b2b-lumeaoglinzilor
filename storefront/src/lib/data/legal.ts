"use server"

import { sdk } from "@/lib/config"
import { getCacheOptions } from "@/lib/data/cookies"

export type LegalPageHandle = "terms" | "gdpr" | "cookies"

export type LegalPage = {
  handle: LegalPageHandle
  title_ro: string
  title_en: string
  content_ro: string
  content_en: string
  updated_at: string
}

export const getLegalPage = async (
  handle: LegalPageHandle
): Promise<LegalPage | null> => {
  const next = {
    ...(await getCacheOptions("legal-pages")),
    revalidate: 3600,
  }

  try {
    const { legal_page } = await sdk.client.fetch<{ legal_page: LegalPage }>(
      `/store/legal-pages/${handle}`,
      { method: "GET", next }
    )
    return legal_page
  } catch (e) {
    return null
  }
}
