"use client"

import { deleteAccount } from "@/lib/data/customer"
import Button from "@/modules/common/components/button"
import Input from "@/modules/common/components/input"
import { B2BCustomer } from "@/types"
import { Container, Text, toast } from "@medusajs/ui"
import { useTranslations } from "next-intl"
import { useState } from "react"

const DeleteAccountCard = ({ customer: _customer }: { customer: B2BCustomer }) => {
  const t = useTranslations("DeleteAccount")
  const [confirming, setConfirming] = useState(false)
  const [password, setPassword] = useState("")
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    if (!password) {
      return
    }

    setIsDeleting(true)
    const result = await deleteAccount(password)

    if (!result.success) {
      toast.error(t("error"))
      setIsDeleting(false)
      return
    }

    window.location.href = "/"
  }

  return (
    <div className="h-fit">
      <Container className="p-0 overflow-hidden">
        <div className="flex flex-col gap-y-2 border-b border-lamp-line p-4">
          <Text className="font-medium text-lamp-ink">{t("heading")}</Text>
          <Text className="text-small-regular text-lamp-muted">
            {t("description")}
          </Text>

          {confirming && (
            <div className="flex flex-col gap-y-2 mt-2 max-w-sm">
              <Input
                label={t("passwordLabel")}
                name="delete-account-password"
                type="password"
                autoComplete="current-password"
                className="bg-lamp-surface"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 bg-lamp-raised p-4">
          {confirming ? (
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  setConfirming(false)
                  setPassword("")
                }}
                disabled={isDeleting}
              >
                {t("cancel")}
              </Button>
              <Button
                variant="danger"
                onClick={handleDelete}
                isLoading={isDeleting}
                disabled={!password}
              >
                {t("confirmDelete")}
              </Button>
            </>
          ) : (
            <Button variant="danger" onClick={() => setConfirming(true)}>
              {t("deleteButton")}
            </Button>
          )}
        </div>
      </Container>
    </div>
  )
}

export default DeleteAccountCard
