import { getRequestConfig } from "next-intl/server"
import { cookies } from "next/headers"
import { defaultLocale, isLocale, LOCALE_COOKIE } from "./locales"

// Messages are split into one JSON file per storefront area (see messages/{locale}/*.json)
// instead of one giant file per locale - keeps unrelated translation work from touching
// the same file. Add new group imports here as new areas get translated; every group's
// top-level namespace keys get merged into one flat messages object per locale.
import enCommon from "../../messages/en/common.json"
import enShop from "../../messages/en/shop.json"
import enCartCheckout from "../../messages/en/cart-checkout.json"
import enAccount from "../../messages/en/account.json"
import enLegal from "../../messages/en/legal.json"
import enContact from "../../messages/en/contact.json"
import roCommon from "../../messages/ro/common.json"
import roShop from "../../messages/ro/shop.json"
import roCartCheckout from "../../messages/ro/cart-checkout.json"
import roAccount from "../../messages/ro/account.json"
import roLegal from "../../messages/ro/legal.json"
import roContact from "../../messages/ro/contact.json"

// Some namespaces (e.g. "AddressForm", "Company") are contributed to by more than
// one group file with non-overlapping keys, so groups must be deep-merged per
// namespace rather than shallow-spread - a shallow spread lets a later group
// silently wipe out an earlier group's keys for the same namespace.
function deepMerge(...sources: Record<string, unknown>[]) {
  const result: Record<string, unknown> = {}
  for (const source of sources) {
    for (const [namespace, value] of Object.entries(source)) {
      const existing = result[namespace]
      result[namespace] =
        existing &&
        typeof existing === "object" &&
        typeof value === "object" &&
        !Array.isArray(existing) &&
        !Array.isArray(value)
          ? { ...existing, ...value }
          : value
    }
  }
  return result
}

const messagesByLocale = {
  en: deepMerge(enCommon, enShop, enCartCheckout, enAccount, enLegal, enContact),
  ro: deepMerge(roCommon, roShop, roCartCheckout, roAccount, roLegal, roContact),
} as const

export default getRequestConfig(async () => {
  const cookieStore = await cookies()
  const cookieLocale = cookieStore.get(LOCALE_COOKIE)?.value
  const locale = isLocale(cookieLocale) ? cookieLocale : defaultLocale

  return {
    locale,
    messages: messagesByLocale[locale],
  }
})
