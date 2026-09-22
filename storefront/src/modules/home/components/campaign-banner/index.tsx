import { getActiveCampaign } from "@/lib/data/campaigns"
import { getTranslations } from "next-intl/server"

const CampaignBanner = async () => {
  const [campaign, t] = await Promise.all([
    getActiveCampaign(),
    getTranslations("CampaignBanner"),
  ])

  if (!campaign) {
    return null
  }

  const endsAt = campaign.ends_at
    ? new Date(campaign.ends_at).toLocaleDateString("ro-RO", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null

  return (
    <div className="grain relative border-y border-lamp-line bg-brass text-lamp-surface">
      <div className="content-container flex flex-col items-center gap-1 py-4 text-center small:flex-row small:justify-center small:gap-3">
        <p className="font-medium">{campaign.name}</p>
        {campaign.description && (
          <p className="text-sm opacity-90">{campaign.description}</p>
        )}
        {endsAt && (
          <p className="text-xs opacity-80">{t("until", { date: endsAt })}</p>
        )}
      </div>
    </div>
  )
}

export default CampaignBanner
