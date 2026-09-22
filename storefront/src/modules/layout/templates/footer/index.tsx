import { listCategories } from "@/lib/data/categories"
import { listCollections } from "@/lib/data/collections"
import { getContactInfo } from "@/lib/data/contact"
import { STORE_NAME } from "@/lib/site-config"
import { Text, clx } from "@medusajs/ui"
import { getLocale, getTranslations } from "next-intl/server"

import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import {
  FacebookIcon,
  InstagramIcon,
  MapPinIcon,
} from "@/modules/common/icons/social"

export default async function Footer() {
  const t = await getTranslations("Footer")
  const locale = await getLocale()
  const { collections: allCollections } = await listCollections({
    offset: "0",
    limit: "6",
    fields: "*products",
  })
  // O colecție fără produse duce la o pagină goală ("Niciun produs găsit
  // pentru această categorie") - nu are rost să fie listată în footer.
  const collections = allCollections.filter(
    (c) => (c.products?.length ?? 0) > 0
  )
  const product_categories = await listCategories({
    offset: 0,
    limit: 6,
  })
  const contactInfo = await getContactInfo()
  const hours = contactInfo
    ? locale === "ro"
      ? contactInfo.hours_ro || contactInfo.hours_en
      : contactInfo.hours_en || contactInfo.hours_ro
    : ""

  return (
    <footer className="street-chrome border-t border-street-line w-full">
      <div className="content-container flex flex-col w-full">
        <div className="flex flex-col gap-y-8 xsmall:flex-row items-start justify-between py-20">
          <div>
            <LocalizedClientLink
              href="/"
              className="font-display text-2xl tracking-wide text-street-ink hover:text-white"
            >
              {STORE_NAME}
            </LocalizedClientLink>
          </div>
          <div className="text-small-regular gap-10 md:gap-x-16 grid grid-cols-2 md:grid-cols-4">
            {product_categories && product_categories?.length > 0 && (
              <div className="flex flex-col gap-y-2">
                <span className="plate-label text-brass-tint">
                  {t("categories")}
                </span>
                <ul
                  className="grid grid-cols-1 gap-2"
                  data-testid="footer-categories"
                >
                  {product_categories?.slice(0, 6).map((c) => {
                    if (c.parent_category) {
                      return
                    }

                    const children =
                      c.category_children?.map((child) => ({
                        name: child.name,
                        handle: child.handle,
                        id: child.id,
                      })) || null

                    return (
                      <li
                        className="flex flex-col gap-2 text-street-muted text-sm"
                        key={c.id}
                      >
                        <LocalizedClientLink
                          className={clx(
                            "text-street-muted hover:text-street-ink transition-colors",
                            children && "txt-small-plus"
                          )}
                          href={`/categories/${c.handle}`}
                          data-testid="category-link"
                        >
                          {c.name}
                        </LocalizedClientLink>
                        {children && (
                          <ul className="grid grid-cols-1 ml-3 gap-2">
                            {children &&
                              children.map((child) => (
                                <li key={child.id}>
                                  <LocalizedClientLink
                                    className="text-street-muted hover:text-street-ink transition-colors"
                                    href={`/categories/${child.handle}`}
                                    data-testid="category-link"
                                  >
                                    {child.name}
                                  </LocalizedClientLink>
                                </li>
                              ))}
                          </ul>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
            {collections && collections.length > 0 && (
              <div className="flex flex-col gap-y-2">
                <span className="plate-label text-brass-tint">
                  {t("collections")}
                </span>
                <ul
                  className={clx(
                    "grid grid-cols-1 gap-2 text-street-muted text-sm",
                    {
                      "grid-cols-2": (collections?.length || 0) > 3,
                    }
                  )}
                >
                  {collections?.slice(0, 6).map((c) => (
                    <li key={c.id}>
                      <LocalizedClientLink
                        className="text-street-muted hover:text-street-ink transition-colors"
                        href={`/collections/${c.handle}`}
                      >
                        {c.title}
                      </LocalizedClientLink>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex flex-col gap-y-2">
              <span className="plate-label text-brass-tint">
                {t("legal")}
              </span>
              <ul className="grid grid-cols-1 gap-2 text-street-muted text-sm">
                <li>
                  <LocalizedClientLink
                    className="text-street-muted hover:text-street-ink transition-colors"
                    href="/contact"
                  >
                    {t("contact")}
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    className="text-street-muted hover:text-street-ink transition-colors"
                    href="/terms-of-sale"
                  >
                    {t("terms")}
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    className="text-street-muted hover:text-street-ink transition-colors"
                    href="/privacy-policy"
                  >
                    {t("privacy")}
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    className="text-street-muted hover:text-street-ink transition-colors"
                    href="/cookie-policy"
                  >
                    {t("cookiePolicy")}
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    className="text-street-muted hover:text-street-ink transition-colors"
                    href="/cookie-settings"
                  >
                    {t("cookieSettings")}
                  </LocalizedClientLink>
                </li>
              </ul>
            </div>
            {contactInfo &&
              (contactInfo.facebook_url ||
                contactInfo.instagram_url ||
                contactInfo.address) && (
                <div className="flex flex-col gap-y-2">
                  <span className="plate-label text-brass-tint">
                    {t("contact")}
                  </span>
                  <ul className="grid grid-cols-1 gap-2 text-street-muted text-sm">
                    {contactInfo.facebook_url && (
                      <li>
                        <a
                          href={contactInfo.facebook_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 text-street-muted hover:text-street-ink transition-colors"
                        >
                          <FacebookIcon className="w-4 h-4 shrink-0" />
                          {STORE_NAME}
                        </a>
                      </li>
                    )}
                    {contactInfo.instagram_url && (
                      <li>
                        <a
                          href={contactInfo.instagram_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 text-street-muted hover:text-street-ink transition-colors"
                        >
                          <InstagramIcon className="w-4 h-4 shrink-0" />
                          {STORE_NAME}
                        </a>
                      </li>
                    )}
                    {contactInfo.address && (
                      <li>
                        {contactInfo.google_maps_url ? (
                          <a
                            href={contactInfo.google_maps_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 text-street-muted hover:text-street-ink transition-colors"
                          >
                            <MapPinIcon className="w-4 h-4 shrink-0" />
                            {contactInfo.address}
                          </a>
                        ) : (
                          <span className="flex items-center gap-2">
                            <MapPinIcon className="w-4 h-4 shrink-0" />
                            {contactInfo.address}
                          </span>
                        )}
                      </li>
                    )}
                    {contactInfo.phone && (
                      <li>
                        <a
                          href={`tel:${contactInfo.phone}`}
                          className="text-street-muted hover:text-street-ink transition-colors"
                        >
                          {contactInfo.phone}
                        </a>
                      </li>
                    )}
                    {contactInfo.email && (
                      <li>
                        <a
                          href={`mailto:${contactInfo.email}`}
                          className="text-street-muted hover:text-street-ink transition-colors"
                        >
                          {contactInfo.email}
                        </a>
                      </li>
                    )}
                    {hours && <li className="text-street-muted">{hours}</li>}
                  </ul>
                </div>
              )}
          </div>
        </div>
        <div className="flex w-full mb-10 justify-between text-street-muted">
          <Text className="txt-compact-small">
            © {new Date().getFullYear()} {STORE_NAME}. {t("rights")}
          </Text>
        </div>
      </div>
    </footer>
  )
}
