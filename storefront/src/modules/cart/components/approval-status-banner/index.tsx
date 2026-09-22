import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { B2BCart } from "@/types"
import { ApprovalStatusType, ApprovalType } from "@/types/approval"
import { CheckMini, LockClosedSolid, XMarkMini } from "@medusajs/icons"
import { Text } from "@medusajs/ui"
import { useTranslations } from "next-intl"

const ApprovalStatusBanner = ({ cart }: { cart: B2BCart }) => {
  const t = useTranslations("CartApproval")
  const cartApprovalStatus = cart.approval_status?.status

  if (!cartApprovalStatus) {
    return null
  }

  const pendingTypes = new Set(
    (cart.approvals ?? [])
      .filter((a) => a.status === ApprovalStatusType.PENDING)
      .map((a) => a.type)
  )
  const awaitingAdmin = pendingTypes.has(ApprovalType.ADMIN)
  const awaitingSalesManager = pendingTypes.has(ApprovalType.SALES_MANAGER)
  const approver =
    awaitingAdmin && awaitingSalesManager
      ? t("awaitingBoth")
      : awaitingSalesManager
      ? t("awaitingSalesManager")
      : t("awaitingAdmin")

  return (
    <div className="lamp-panel flex gap-3 p-4">
      {cartApprovalStatus === ApprovalStatusType.PENDING && (
        <>
          <LockClosedSolid className="w-5 h-5 text-brass-deep shrink-0 mt-0.5" />
          <div className="flex flex-col gap-y-1">
            <span className="plate-label">{t("pendingTitle")}</span>
            <Text className="text-lamp-ink text-sm">
              {t("pendingBody", { approver })}
            </Text>
            <Text className="text-lamp-muted text-sm">{t("pendingNote")}</Text>
          </div>
        </>
      )}

      {cartApprovalStatus === ApprovalStatusType.REJECTED && (
        <>
          <XMarkMini className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="flex flex-col gap-y-1">
            <span className="plate-label">{t("rejectedTitle")}</span>
            <Text className="text-lamp-ink text-sm">
              {t("rejectedPrefix")}{" "}
              <LocalizedClientLink
                href="/checkout"
                className="text-brass-deep underline hover:text-brass"
              >
                {t("checkoutPage")}
              </LocalizedClientLink>
              .
            </Text>
          </div>
        </>
      )}

      {cartApprovalStatus === ApprovalStatusType.APPROVED && (
        <>
          <CheckMini className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="flex flex-col gap-y-1">
            <span className="plate-label">{t("approvedTitle")}</span>
            <Text className="text-lamp-ink text-sm">{t("approved")}</Text>
          </div>
        </>
      )}
    </div>
  )
}

export default ApprovalStatusBanner
