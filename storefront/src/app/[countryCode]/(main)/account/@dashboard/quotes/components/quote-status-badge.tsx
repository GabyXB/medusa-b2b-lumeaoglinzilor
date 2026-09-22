"use client"

import { StatusBadge } from "@medusajs/ui"
import { useTranslations } from "next-intl"

const StatusKeys: Record<string, string> = {
  accepted: "statusAccepted",
  customer_rejected: "statusCustomerRejected",
  merchant_rejected: "statusMerchantRejected",
  pending_merchant: "statusPendingMerchant",
  pending_customer: "statusPendingCustomer",
}

const StatusColors: Record<string, "green" | "orange" | "red" | "blue"> = {
  accepted: "green",
  customer_rejected: "red",
  merchant_rejected: "red",
  pending_merchant: "orange",
  pending_customer: "orange",
}

export default function QuoteStatusBadge({ status }: { status: string }) {
  const t = useTranslations("Quotes")

  const key = StatusKeys[status]

  return (
    <StatusBadge color={StatusColors[status]}>
      {key ? t(key as Parameters<typeof t>[0]) : status}
    </StatusBadge>
  )
}
