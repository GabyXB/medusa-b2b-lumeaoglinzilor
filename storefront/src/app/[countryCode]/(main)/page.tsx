import { listCategories } from "@/lib/data/categories"
import { STORE_NAME } from "@/lib/site-config"
import { pageAlternates, pageSocial } from "@/lib/util/metadata"
import B2BBand from "@/modules/home/components/b2b-band"
import CampaignBanner from "@/modules/home/components/campaign-banner"
import CategoryVitrine from "@/modules/home/components/category-vitrine"
import FeaturedProducts from "@/modules/home/components/featured-products"
import Hero from "@/modules/home/components/hero"
import TrustStrip from "@/modules/home/components/trust-strip"
import SkeletonFeaturedProducts from "@/modules/skeletons/templates/skeleton-featured-products"
import { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { Suspense } from "react"

export async function generateMetadata(props: {
  params: Promise<{ countryCode: string }>
}): Promise<Metadata> {
  const { countryCode } = await props.params
  const t = await getTranslations("Home")

  return {
    // Homepage title is the bare store name, not "Home | Store".
    title: { absolute: STORE_NAME },
    description: t("metaDescription"),
    ...pageSocial(STORE_NAME, t("metaDescription")),
    alternates: pageAlternates(countryCode, ""),
  }
}

export default async function Home(props: {
  params: Promise<{ countryCode: string }>
}) {
  const params = await props.params
  const { countryCode } = params

  const categories = await listCategories({ limit: 6 }).catch(() => [])

  return (
    <div className="flex flex-col">
      <CampaignBanner />
      <Hero />
      <TrustStrip />
      <CategoryVitrine categories={categories} />
      <div id="selectie" className="scroll-mt-24">
        <Suspense fallback={<SkeletonFeaturedProducts />}>
          <FeaturedProducts countryCode={countryCode} />
        </Suspense>
      </div>
      <B2BBand />
    </div>
  )
}
