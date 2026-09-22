"use client"

import { sendMyPasswordResetLink } from "@/lib/data/customer"
import Button from "@/modules/common/components/button"
import { B2BCustomer } from "@/types"
import { Container, Text, toast } from "@medusajs/ui"
import { useTranslations } from "next-intl"
import { useState } from "react"

const SecurityCard = ({ customer: _customer }: { customer: B2BCustomer }) => {
  const ts = useTranslations("Security")
  const [isSending, setIsSending] = useState(false)

  const handleResetLink = async () => {
    setIsSending(true)
    try {
      await sendMyPasswordResetLink()
      toast.success(ts("resetLinkSent"))
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div className="h-fit">
      <Container className="p-0 overflow-hidden">
        <div className="grid grid-cols-2 gap-4 border-b border-lamp-line p-4">
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{ts("password")}</Text>
            <Text className=" text-lamp-muted">***************</Text>
            <Text className="text-small-regular text-lamp-muted">
              {ts("resetHint")}
            </Text>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 bg-lamp-raised p-4">
          <Button
            variant="secondary"
            onClick={handleResetLink}
            isLoading={isSending}
          >
            {ts("changePassword")}
          </Button>
        </div>
      </Container>
    </div>
  )
}

export default SecurityCard
