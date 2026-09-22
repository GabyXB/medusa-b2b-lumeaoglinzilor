import ApprovedApprovalRequestsAdminList from "@/modules/account/components/approval-requests-admin-list/approved-list"
import PendingApprovalRequestsAdminList from "@/modules/account/components/approval-requests-admin-list/pending-list"
import RejectedApprovalRequestsAdminList from "@/modules/account/components/approval-requests-admin-list/rejected-list"
import { Heading } from "@medusajs/ui"
import { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { Suspense } from "react"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Approvals")
  return { title: t("title"), description: t("metaDescription") }
}

export default async function Approvals({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const urlSearchParams = await searchParams
  const t = await getTranslations("Approvals")
  const loading = (
    <div className="text-sm text-lamp-muted py-2">{t("loading")}</div>
  )

  return (
    <div className="w-full flex flex-col gap-y-6">
      <div className="relative pb-4">
        <h1 className="font-display text-2xl tracking-wide text-lamp-ink">
          {t("title")}
        </h1>
        <span className="rule-draw absolute bottom-0 left-0 h-px w-full bg-brass/40" />
      </div>

      <Heading level="h2" className="plate-label">
        {t("subtitlePending")}
      </Heading>
      <Suspense fallback={loading}>
        <PendingApprovalRequestsAdminList searchParams={urlSearchParams} />
      </Suspense>

      <Heading level="h2" className="plate-label">
        {t("subtitleApproved")}
      </Heading>
      <Suspense fallback={loading}>
        <ApprovedApprovalRequestsAdminList searchParams={urlSearchParams} />
      </Suspense>

      <Heading level="h2" className="plate-label">
        {t("subtitleRejected")}
      </Heading>
      <Suspense fallback={loading}>
        <RejectedApprovalRequestsAdminList searchParams={urlSearchParams} />
      </Suspense>
    </div>
  )
}
