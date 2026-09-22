import { Metadata } from "next"
import { getLocale } from "next-intl/server"
import { notFound } from "next/navigation"
import { getLegalPage } from "@/lib/data/legal"
import { pageSocial } from "@/lib/util/metadata"
import LegalPageTemplate from "@/modules/legal/templates/legal-page-template"

export async function generateMetadata(): Promise<Metadata> {
  const page = await getLegalPage("cookies")
  const locale = await getLocale()
  const title = page
    ? locale === "ro"
      ? page.title_ro
      : page.title_en
    : "Politică de cookie-uri"
  return { title, ...pageSocial(title) }
}

export default async function CookiePolicyPage() {
  const page = await getLegalPage("cookies")

  if (!page) {
    notFound()
  }

  return <LegalPageTemplate page={page} />
}
