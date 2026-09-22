import { getTranslations } from "next-intl/server"

/**
 * Trust strip — four engraved-line assurances. Adopted from the Romanian
 * retail convention (Altex et al.) but drawn in the Vitrina world: brass
 * hairline icons on a lamplit band, no loud badges.
 */
const Icon = ({ d }: { d: string }) => (
  <svg
    viewBox="0 0 32 32"
    className="h-8 w-8 shrink-0 text-brass"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.25"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
)

const ICONS = {
  // ruler
  advice:
    "M4 20 L20 4 L28 12 L12 28 Z M9 21 l2 2 M13 17 l3 3 M17 13 l2 2 M21 9 l3 3",
  // crate / delivery
  delivery:
    "M6 10 L16 5 L26 10 L26 22 L16 27 L6 22 Z M6 10 L16 15 L26 10 M16 15 L16 27 M11 7.5 L21 12.5",
  // shield with check
  business:
    "M16 4 C22 6 26 7 26 7 C26 18 22 25 16 28 C10 25 6 18 6 7 C6 7 10 6 16 4 Z M11.5 15 l3 3 l6 -7",
  // arrow loop / return
  return:
    "M9 12 A8 8 0 1 1 8 20 M9 12 L5 12 M9 12 L9 16",
}

const TrustStrip = async () => {
  const t = await getTranslations("HomeExtras")

  const items = [
    { icon: ICONS.delivery, title: t("trustDelivery"), sub: t("trustDeliverySub") },
    { icon: ICONS.advice, title: t("trustAdvice"), sub: t("trustAdviceSub") },
    { icon: ICONS.business, title: t("trustBusiness"), sub: t("trustBusinessSub") },
    { icon: ICONS.return, title: t("trustReturn"), sub: t("trustReturnSub") },
  ]

  return (
    <div className="grain relative border-y border-lamp-line bg-lamp-raised">
      <ul className="content-container grid grid-cols-1 gap-6 py-8 small:grid-cols-2 medium:grid-cols-4 medium:gap-4">
        {items.map((it, i) => (
          <li key={i} className="flex items-start gap-3">
            <Icon d={it.icon} />
            <div>
              <p className="font-medium text-lamp-ink leading-snug">{it.title}</p>
              <p className="mt-0.5 text-xs leading-snug text-lamp-muted">
                {it.sub}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default TrustStrip
