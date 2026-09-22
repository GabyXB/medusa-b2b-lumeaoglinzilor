import { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { notFound } from "next/navigation"
import { getContactInfo } from "@/lib/data/contact"
import { pageSocial } from "@/lib/util/metadata"
import ContactTemplate from "@/modules/contact/templates/contact-template"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Contact")
  return { title: t("title"), ...pageSocial(t("title")) }
}

export default async function ContactPage() {
  const info = await getContactInfo()

  if (!info) {
    notFound()
  }

  return <ContactTemplate info={info} />
}
