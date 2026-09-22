import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import OrnamentDivider from "@/modules/common/components/ornament-divider"
import { HttpTypes } from "@medusajs/types"
import { getTranslations } from "next-intl/server"

/**
 * Category vitrine — the shop window split into panes, one per mirror type.
 * Each pane is a lit window with the mirror shape it stands for. Adopted from
 * the retail "shop by category" tile row, rendered as the Vitrina's own glass.
 *
 * Uses real Medusa categories when they exist; otherwise falls back to the five
 * canonical mirror types (replace these with real categories once created).
 */

const SHAPES = [
  // arched hallway mirror
  (
    <path
      key="a"
      d="M14 38 V20 a10 10 0 0 1 20 0 V38 a2 2 0 0 1 -2 2 H16 a2 2 0 0 1 -2 -2 Z"
    />
  ),
  // round
  <circle key="b" cx="24" cy="26" r="14" />,
  // framed rectangle
  <rect key="c" x="10" y="12" width="28" height="30" rx="1" />,
  // floor / leaner (tall, slight lean)
  <rect key="d" x="14" y="6" width="20" height="40" rx="1" transform="rotate(-4 24 26)" />,
  // bathroom (rounded rect, wide)
  <rect key="e" x="8" y="16" width="32" height="22" rx="6" />,
]

const VitrinePane = ({
  href,
  label,
  shape,
  delay,
}: {
  href: string
  label: string
  shape: React.ReactNode
  delay: number
}) => (
  <LocalizedClientLink
    href={href}
    className="group relative block overflow-hidden rounded-[2px] border border-brass/40 bg-street-900"
    style={{ animationDelay: `${delay}ms` }}
  >
    {/* warm interior light, brightens on hover */}
    <div
      className="absolute inset-0 opacity-70 transition-opacity duration-500 group-hover:opacity-100"
      style={{
        background:
          "radial-gradient(120% 90% at 50% 20%, rgba(243,226,189,0.35), rgba(182,137,63,0.12) 45%, transparent 75%)",
      }}
    />
    {/* mullion cross */}
    <div className="pointer-events-none absolute inset-0">
      <div className="absolute left-1/2 top-0 h-full w-px bg-brass/25" />
      <div className="absolute left-0 top-1/2 h-px w-full bg-brass/25" />
    </div>
    <div className="relative flex aspect-[5/6] flex-col items-center justify-center gap-4 p-5">
      <svg
        viewBox="0 0 48 52"
        className="h-20 w-20 text-brass-tint transition-transform duration-500 group-hover:scale-105"
        fill="rgba(239,226,198,0.12)"
        stroke="currentColor"
        strokeWidth="1.25"
      >
        {shape}
      </svg>
    </div>
    <div className="relative border-t border-brass/25 bg-street-800/60 px-4 py-3 text-center">
      <span className="font-display text-sm tracking-wide text-street-ink">
        {label}
      </span>
    </div>
    {/* sheen sweep on hover */}
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -inset-y-6 -left-1/3 w-1/3 skew-x-[-12deg] bg-white/10 transition-transform duration-700 ease-out group-hover:translate-x-[420%]" />
    </div>
  </LocalizedClientLink>
)

const CategoryVitrine = async ({
  categories,
}: {
  categories?: HttpTypes.StoreProductCategory[]
}) => {
  const t = await getTranslations("HomeExtras")

  const real = (categories ?? [])
    .filter((c) => !c.parent_category_id)
    .slice(0, 5)

  const fallback = [
    { label: t("catHol"), href: "/store" },
    { label: t("catRotunde"), href: "/store" },
    { label: t("catRama"), href: "/store" },
    { label: t("catPodea"), href: "/store" },
    { label: t("catBaie"), href: "/store" },
  ]

  const panes =
    real.length >= 3
      ? real.map((c) => ({ label: c.name, href: `/categories/${c.handle}` }))
      : fallback

  return (
    <section className="content-container py-16 small:py-20">
      <div className="mb-8">
        <p className="plate-label">{t("categoriesKicker")}</p>
        <h2 className="mt-1 font-display text-2xl tracking-wide text-lamp-ink small:text-3xl">
          {t("categoriesTitle")}
        </h2>
      </div>
      <div className="grid grid-cols-2 gap-4 small:grid-cols-3 medium:grid-cols-5">
        {panes.map((p, i) => (
          <VitrinePane
            key={i}
            href={p.href}
            label={p.label}
            shape={SHAPES[i % SHAPES.length]}
            delay={i * 70}
          />
        ))}
      </div>
      <OrnamentDivider className="mt-14" />
    </section>
  )
}

export default CategoryVitrine
