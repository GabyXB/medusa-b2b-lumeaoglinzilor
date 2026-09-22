import { retrieveCustomer } from "@/lib/data/customer"
import { listRegions } from "@/lib/data/regions"
import DeleteAccountCard from "@/modules/account/components/delete-account-card"
import ProfileCard from "@/modules/account/components/profile-card"
import SecurityCard from "@/modules/account/components/security-card"
import { Heading } from "@medusajs/ui"
import { Metadata } from "next"
import { notFound } from "next/navigation"
import { getTranslations } from "next-intl/server"

export const metadata: Metadata = {
  title: "Profil",
  description: "Vezi și editează datele profilului tău.",
  robots: { index: false, follow: false },
}

export default async function Profile() {
  const customer = await retrieveCustomer()
  const regions = await listRegions()
  const t = await getTranslations("Profile")

  if (!customer || !regions) {
    notFound()
  }

  return (
    <div className="w-full" data-testid="profile-page-wrapper">
      <div className="mb-8 flex flex-col gap-y-4">
        <Heading level="h2" className="text-lg text-lamp-ink">
          {t("detailsTitle")}
        </Heading>
        <ProfileCard customer={customer} />
      </div>
      <div className="mb-8 flex flex-col gap-y-4">
        <Heading level="h2" className="text-lg text-lamp-ink">
          {t("securityTitle")}
        </Heading>
        <SecurityCard customer={customer} />
      </div>
      <div className="mb-8 flex flex-col gap-y-4">
        <DeleteAccountCard customer={customer} />
      </div>
    </div>
  )
}

const Divider = () => {
  return <div className="w-full h-px bg-gray-200" />
}
