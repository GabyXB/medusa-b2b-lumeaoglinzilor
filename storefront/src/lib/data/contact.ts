"use server"

import { sdk } from "@/lib/config"
import { getCacheOptions } from "@/lib/data/cookies"

export type ContactInfo = {
  facebook_url: string
  instagram_url: string
  address: string
  google_maps_url: string
  phone: string
  email: string
  hours_ro: string
  hours_en: string
  intro_ro: string
  intro_en: string
  updated_at: string
}

export const getContactInfo = async (): Promise<ContactInfo | null> => {
  // 60s (nu 3600s ca la alte fetch-uri publice): datele de contact sunt editate
  // rar din admin, dar traficul e mic (doar footer + /contact), deci un TTL scurt
  // nu are cost de performanță vizibil - Next servește instant din cache (ISR
  // stale-while-revalidate) și reîmprospătează în fundal. Scop: modificările din
  // admin apar pe storefront în max. 1 minut, fără restart manual.
  const next = {
    ...(await getCacheOptions("contact-info")),
    revalidate: 60,
  }

  try {
    const { contact_info } = await sdk.client.fetch<{
      contact_info: ContactInfo
    }>("/store/contact-info", { method: "GET", next })
    return contact_info
  } catch (e) {
    return null
  }
}
