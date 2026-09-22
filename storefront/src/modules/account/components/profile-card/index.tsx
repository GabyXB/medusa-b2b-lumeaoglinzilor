"use client"

import { updateCustomer } from "@/lib/data/customer"
import Button from "@/modules/common/components/button"
import Input from "@/modules/common/components/input"
import {
  compact,
  validatePhone,
  validateRequired,
} from "@/lib/util/validation"
import { B2BCustomer } from "@/types/global"
import { Container, Text, clx, toast } from "@medusajs/ui"
import { useTranslations } from "next-intl"
import { useMemo, useState } from "react"

const ProfileCard = ({ customer }: { customer: B2BCustomer }) => {
  const t = useTranslations("Fields")
  const tp = useTranslations("Profile")
  const tError = useTranslations("Validation")
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [touched, setTouched] = useState<Record<string, boolean>>({})

  const { first_name, last_name, phone } = customer

  const [customerData, setCustomerData] = useState({
    first_name: first_name ?? "",
    last_name: last_name ?? "",
    phone: phone ?? "",
  })

  const errors = useMemo(
    () =>
      compact({
        first_name: validateRequired(customerData.first_name),
        last_name: validateRequired(customerData.last_name),
        phone: validatePhone(customerData.phone, { required: false }),
      }),
    [customerData]
  )

  const errorFor = (name: string) =>
    touched[name] && errors[name] ? tError(errors[name]) : undefined

  const markTouched = (name: string) =>
    setTouched((prev) => ({ ...prev, [name]: true }))

  const handleSave = async () => {
    if (Object.keys(errors).length > 0) {
      setTouched({ first_name: true, last_name: true, phone: true })
      return
    }
    setIsSaving(true)
    await updateCustomer(customerData).catch(() => {
      toast.error(tp("errorUpdatingCustomer"))
    })
    setIsSaving(false)
    setIsEditing(false)

    toast.success(tp("customerUpdated"))
  }

  return (
    <div className="h-fit">
      <Container className="p-0 overflow-hidden">
        <form
          className={clx(
            "grid grid-cols-2 gap-4 border-b border-lamp-line overflow-hidden transition-all duration-300 ease-in-out",
            {
              "max-h-[244px] opacity-100 p-4": isEditing,
              "max-h-0 opacity-0": !isEditing,
            }
          )}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              handleSave()
            }
          }}
        >
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{t("firstName")}</Text>
            <Input
              label={t("firstName")}
              name="first_name"
              value={customerData.first_name}
              onChange={(e) =>
                setCustomerData({
                  ...customerData,
                  first_name: e.target.value,
                })
              }
              onBlur={() => markTouched("first_name")}
              error={errorFor("first_name")}
            />
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{t("lastName")}</Text>
            <Input
              label={t("lastName")}
              name="last_name"
              value={customerData.last_name}
              onChange={(e) =>
                setCustomerData({
                  ...customerData,
                  last_name: e.target.value,
                })
              }
              onBlur={() => markTouched("last_name")}
              error={errorFor("last_name")}
            />
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{t("email")}</Text>
            <Text className=" text-lamp-muted">{customer.email}</Text>
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{t("phone")}</Text>
            <Input
              label={t("phone")}
              name="phone"
              value={customerData.phone}
              onChange={(e) =>
                setCustomerData({ ...customerData, phone: e.target.value })
              }
              onBlur={() => markTouched("phone")}
              error={errorFor("phone")}
            />
          </div>
        </form>
        <div
          className={clx(
            "grid grid-cols-2 gap-4 border-b border-lamp-line transition-all duration-300 ease-in-out",
            {
              "opacity-0 max-h-0": isEditing,
              "opacity-100 max-h-[214px] p-4": !isEditing,
            }
          )}
        >
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{t("firstName")}</Text>
            <Text className=" text-lamp-muted">{customer.first_name}</Text>
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{t("lastName")}</Text>
            <Text className=" text-lamp-muted">{customer.last_name}</Text>
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{t("email")}</Text>
            <Text className=" text-lamp-muted">{customer.email}</Text>
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{t("phone")}</Text>
            <Text className=" text-lamp-muted">{customer.phone}</Text>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 bg-lamp-raised p-4">
          {isEditing ? (
            <>
              <Button
                variant="secondary"
                onClick={() => setIsEditing(false)}
                disabled={isSaving}
              >
                {t("cancel")}
              </Button>
              <Button
                variant="primary"
                onClick={handleSave}
                isLoading={isSaving}
                disabled={Object.keys(errors).length > 0}
              >
                {t("save")}
              </Button>
            </>
          ) : (
            <Button variant="secondary" onClick={() => setIsEditing(true)}>
              {t("edit")}
            </Button>
          )}
        </div>
      </Container>
    </div>
  )
}

export default ProfileCard
