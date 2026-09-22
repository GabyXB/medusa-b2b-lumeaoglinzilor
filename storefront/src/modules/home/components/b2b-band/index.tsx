import { retrieveCustomer } from "@/lib/data/customer"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { getTranslations } from "next-intl/server"

/**
 * B2B band — half of Lumea Oglinzilor's customers are companies, so the
 * account layer gets its own section on the homepage. Dusk field (the street),
 * three engraved cards for the mechanism, one brass action.
 *
 * Shown to anonymous visitors only: the whole section is an onboarding pitch
 * ("open a company account"), so for any signed-in customer it renders nothing
 * — they already have an account (with or without a company attached).
 */
const CardIcon = ({ d }: { d: string }) => (
  <svg
    viewBox="0 0 32 32"
    className="h-9 w-9 text-brass"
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

const B2BBand = async () => {
  const customer = await retrieveCustomer().catch(() => null)

  // Signed-in customers already have an account — hide the onboarding pitch
  // entirely (not disabled, removed from the DOM).
  if (customer) {
    return null
  }

  const t = await getTranslations("HomeExtras")

  const cards = [
    {
      // building
      icon: "M8 28 V8 a2 2 0 0 1 2 -2 h12 a2 2 0 0 1 2 2 V28 M8 28 H24 M12 11 h2 M18 11 h2 M12 16 h2 M18 16 h2 M12 21 h2 M18 21 h2 M4 28 H28",
      title: t("b2bCompanyTitle"),
      text: t("b2bCompanyText"),
    },
    {
      // gauge
      icon: "M6 22 a10 10 0 1 1 20 0 M16 22 L22 13 M6 22 H26",
      title: t("b2bLimitsTitle"),
      text: t("b2bLimitsText"),
    },
    {
      // stamp / check on doc
      icon: "M9 4 h9 l5 5 v19 a1 1 0 0 1 -1 1 H9 a1 1 0 0 1 -1 -1 V5 a1 1 0 0 1 1 -1 Z M18 4 v5 h5 M12 18 l3 3 l6 -7",
      title: t("b2bApprovalsTitle"),
      text: t("b2bApprovalsText"),
    },
  ]

  return (
    <section className="street-chrome relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(80% 60% at 15% 0%, rgba(182,137,63,0.14), transparent 60%)",
        }}
      />
      <div className="content-container relative py-14 small:py-20">
        <p className="plate-label text-brass-tint">{t("b2bKicker")}</p>
        <h2 className="mt-2 max-w-2xl font-display text-2xl leading-tight tracking-wide text-street-ink small:text-4xl">
          {t("b2bTitle")}
        </h2>

        <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-[2px] border border-street-line bg-street-line small:grid-cols-3">
          {cards.map((c, i) => (
            <div
              key={i}
              className="bg-street-900 p-6"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <CardIcon d={c.icon} />
              <h3 className="mt-4 font-display text-lg tracking-wide text-street-ink">
                {c.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-street-muted">
                {c.text}
              </p>
            </div>
          ))}
        </div>

        <LocalizedClientLink
          href="/account?view=register"
          className="brass-btn mt-10"
        >
          {t("b2bCta")}
        </LocalizedClientLink>
      </div>
    </section>
  )
}

export default B2BBand
