import { getLocale, getTranslations } from "next-intl/server"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import OrnamentDivider from "@/modules/common/components/ornament-divider"
import { ContactInfo } from "@/lib/data/contact"
import {
  FacebookIcon,
  InstagramIcon,
  MapPinIcon,
} from "@/modules/common/icons/social"

const ContactTemplate = async ({ info }: { info: ContactInfo }) => {
  const locale = await getLocale()
  const t = await getTranslations("Contact")

  const isRo = locale === "ro"
  const intro = isRo ? info.intro_ro : info.intro_en
  const introFallback = isRo ? info.intro_en : info.intro_ro
  const hours = isRo ? info.hours_ro : info.hours_en
  const hoursFallback = isRo ? info.hours_en : info.hours_ro

  return (
    <div className="content-container py-12">
      <div className="max-w-3xl mx-auto flex flex-col gap-8">
        <div>
          <h1 className="font-display text-3xl tracking-wide text-lamp-ink mb-2">
            {t("title")}
          </h1>
          {(intro?.trim() || introFallback?.trim()) && (
            <p className="text-lamp-muted text-base-regular">
              {intro?.trim() ? intro : introFallback}
            </p>
          )}
          <OrnamentDivider className="mt-4" />
        </div>

        <div className="lamp-panel grid grid-cols-1 sm:grid-cols-2 gap-6 p-6">
          {info.address && (
            <div className="flex flex-col gap-1">
              <span className="plate-label">{t("address")}</span>
              {info.google_maps_url ? (
                <a
                  href={info.google_maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-lamp-ink hover:text-brass-deep transition-colors flex items-center gap-2"
                >
                  <MapPinIcon className="w-4 h-4 shrink-0 text-brass" />
                  {info.address}
                </a>
              ) : (
                <span className="flex items-center gap-2 text-lamp-ink">
                  <MapPinIcon className="w-4 h-4 shrink-0 text-brass" />
                  {info.address}
                </span>
              )}
            </div>
          )}

          {info.phone && (
            <div className="flex flex-col gap-1">
              <span className="plate-label">{t("phone")}</span>
              <a
                href={`tel:${info.phone}`}
                className="text-lamp-ink hover:text-brass-deep transition-colors"
              >
                {info.phone}
              </a>
            </div>
          )}

          {info.email && (
            <div className="flex flex-col gap-1">
              <span className="plate-label">{t("email")}</span>
              <a
                href={`mailto:${info.email}`}
                className="text-lamp-ink hover:text-brass-deep transition-colors"
              >
                {info.email}
              </a>
            </div>
          )}

          {(hours?.trim() || hoursFallback?.trim()) && (
            <div className="flex flex-col gap-1">
              <span className="plate-label">{t("hours")}</span>
              <span className="text-lamp-ink">
                {hours?.trim() ? hours : hoursFallback}
              </span>
            </div>
          )}

          {/* În grid-ul 2x2 de mai sus (adresă/telefon/email/program), dacă
              programul lipsește rămâne un slot liber lângă email - punem
              social media aici ca să umple golul în loc să stea izolat mai
              jos într-o cutie pe jumătate goală. */}
          {(info.facebook_url || info.instagram_url) && (
            <div className="flex flex-col gap-1">
              <span className="plate-label">{t("social")}</span>
              <div className="flex items-center gap-4">
                {info.facebook_url && (
                  <a
                    href={info.facebook_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-lamp-ink hover:text-brass-deep transition-colors"
                  >
                    <FacebookIcon className="w-5 h-5 shrink-0 text-brass" />
                    Facebook
                  </a>
                )}
                {info.instagram_url && (
                  <a
                    href={info.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-lamp-ink hover:text-brass-deep transition-colors"
                  >
                    <InstagramIcon className="w-5 h-5 shrink-0 text-brass" />
                    Instagram
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2 text-sm">
          <span className="plate-label">{t("legal")}</span>
          <div className="flex gap-4">
            <LocalizedClientLink
              href="/terms-of-sale"
              className="text-lamp-ink hover:text-brass-deep transition-colors"
            >
              {t("terms")}
            </LocalizedClientLink>
            <LocalizedClientLink
              href="/privacy-policy"
              className="text-lamp-ink hover:text-brass-deep transition-colors"
            >
              {t("privacy")}
            </LocalizedClientLink>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ContactTemplate
