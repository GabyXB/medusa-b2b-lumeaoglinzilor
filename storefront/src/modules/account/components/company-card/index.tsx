"use client"

import { currencySymbolMap } from "@/lib/constants"
import { updateCompany } from "@/lib/data/companies"
import Button from "@/modules/common/components/button"
import Input from "@/modules/common/components/input"
import Select from "@/modules/common/components/native-select"
import {
  compact,
  validateEmail,
  validateIban,
  validatePhone,
  validatePostalCode,
  validateRequired,
} from "@/lib/util/validation"
import {
  ModuleCompanySpendingLimitResetFrequency,
  StoreCompanyResponse,
  StoreUpdateCompany,
} from "@/types"
import { AdminRegionCountry, HttpTypes } from "@medusajs/types"
import { Checkbox, Container, Text, clx, toast } from "@medusajs/ui"
import { useTranslations } from "next-intl"
import { useMemo, useState } from "react"

const CompanyCard = ({
  company,
  regions,
}: StoreCompanyResponse & { regions: HttpTypes.StoreRegion[] }) => {
  const t = useTranslations("Fields")
  const tc = useTranslations("Company")
  const tError = useTranslations("Validation")
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [touched, setTouched] = useState<Record<string, boolean>>({})

  const { updated_at, created_at, employees, ...companyUpdateData } = company

  const [companyData, setCompanyData] = useState(
    companyUpdateData as StoreUpdateCompany
  )

  const errors = useMemo(
    () =>
      compact({
        name: validateRequired(companyData.name),
        email: validateEmail(companyData.email, { required: false }),
        phone: validatePhone(companyData.phone, { required: false }),
        zip: validatePostalCode(companyData.zip, {
          required: false,
          country: companyData.country || "RO",
        }),
        iban: validateIban(companyData.iban),
      }),
    [companyData]
  )

  const errorFor = (name: string) =>
    touched[name] && errors[name] ? tError(errors[name]) : undefined

  const markTouched = (name: string) =>
    setTouched((prev) => ({ ...prev, [name]: true }))

  const handleSave = async () => {
    if (Object.keys(errors).length > 0) {
      setTouched({ name: true, email: true, phone: true, zip: true })
      return
    }
    setIsSaving(true)
    await updateCompany(companyData).catch(() => {
      toast.error(tc("errorUpdatingCompany"))
    })
    setIsSaving(false)
    setIsEditing(false)

    toast.success(tc("companyUpdated"))
  }

  const currenciesInRegions = Array.from(
    new Set(regions.map((region) => region.currency_code))
  )

  const countriesInRegions = Array.from(
    new Set(
      regions.flatMap((region) => region.countries).map((country) => country)
    )
  ) as AdminRegionCountry[]

  return (
    <div className="h-fit">
      <Container className="p-0 overflow-hidden">
        <form
          className={clx(
            "grid grid-cols-2 gap-4 border-b border-lamp-line overflow-hidden transition-all duration-300 ease-in-out ",
            {
              "max-h-[640px] opacity-100 p-4": isEditing,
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
            <Text className="font-medium text-lamp-ink">{t("companyName")}</Text>
            <Input
              label={t("companyName")}
              name="name"
              value={companyData.name || ""}
              onChange={(e) =>
                setCompanyData({ ...companyData, name: e.target.value })
              }
              onBlur={() => markTouched("name")}
              error={errorFor("name")}
            />
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{t("email")}</Text>
            <Input
              label={t("email")}
              name="email"
              value={companyData.email || ""}
              onChange={(e) =>
                setCompanyData({ ...companyData, email: e.target.value })
              }
              onBlur={() => markTouched("email")}
              error={errorFor("email")}
            />
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{t("phone")}</Text>
            <Input
              label={t("phone")}
              name="phone"
              value={companyData.phone || ""}
              onChange={(e) =>
                setCompanyData({ ...companyData, phone: e.target.value })
              }
              onBlur={() => markTouched("phone")}
              error={errorFor("phone")}
            />
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{t("companyVat")}</Text>
            <Input
              label={t("companyVat")}
              name="vat_number"
              value={companyData.vat_number || ""}
              onChange={(e) =>
                setCompanyData({ ...companyData, vat_number: e.target.value })
              }
            />
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">
              {t("companyRegNumber")}
            </Text>
            <Input
              label={t("companyRegNumber")}
              name="registration_number"
              value={companyData.registration_number || ""}
              onChange={(e) =>
                setCompanyData({
                  ...companyData,
                  registration_number: e.target.value,
                })
              }
            />
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{t("iban")}</Text>
            <Input
              label={t("iban")}
              name="iban"
              value={companyData.iban || ""}
              onChange={(e) =>
                setCompanyData({ ...companyData, iban: e.target.value })
              }
              error={errorFor("iban")}
              onBlur={() => markTouched("iban")}
            />
          </div>
          <div className="flex flex-col gap-y-2 justify-end">
            <div className="flex items-center gap-2">
              <Checkbox
                id="is_vat_payer-checkbox"
                checked={!!companyData.is_vat_payer}
                onCheckedChange={(checked) =>
                  setCompanyData({ ...companyData, is_vat_payer: !!checked })
                }
              />
              <Text
                className="font-medium text-lamp-ink cursor-pointer"
                onClick={() =>
                  setCompanyData({
                    ...companyData,
                    is_vat_payer: !companyData.is_vat_payer,
                  })
                }
              >
                {t("isVatPayer")}
              </Text>
            </div>
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{t("address")}</Text>
            <Input
              label={t("address")}
              name="address"
              value={companyData.address || ""}
              onChange={(e) =>
                setCompanyData({ ...companyData, address: e.target.value })
              }
            />
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{t("city")}</Text>
            <Input
              label={t("city")}
              name="city"
              value={companyData.city || ""}
              onChange={(e) =>
                setCompanyData({ ...companyData, city: e.target.value })
              }
            />
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{t("state")}</Text>
            <Input
              label={t("state")}
              name="state"
              value={companyData.state || ""}
              onChange={(e) =>
                setCompanyData({ ...companyData, state: e.target.value })
              }
            />
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{t("zip")}</Text>
            <Input
              label={t("zip")}
              name="zip"
              value={companyData.zip || ""}
              onChange={(e) =>
                setCompanyData({ ...companyData, zip: e.target.value })
              }
              onBlur={() => markTouched("zip")}
              error={errorFor("zip")}
            />
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{t("country")}</Text>
            <Select
              name="country"
              value={companyData.country || ""}
              onChange={(e) =>
                setCompanyData({ ...companyData, country: e.target.value })
              }
            >
              {countriesInRegions.map((country, index) => (
                <option key={index} value={country.id}>
                  {country.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{t("currency")}</Text>
            <Select
              name="currency_code"
              value={companyData.currency_code || ""}
              onChange={(e) =>
                setCompanyData({
                  ...companyData,
                  currency_code: e.target.value as string,
                })
              }
            >
              {currenciesInRegions.map((currency) => (
                <option key={currency} value={currency}>
                  {currency.toUpperCase()} ({currencySymbolMap[currency]})
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">
              {tc("spendingLimitResetFrequency")}
            </Text>
            <Select
              name="spending_limit_reset_frequency"
              value={companyData.spending_limit_reset_frequency || ""}
              onChange={(e) =>
                setCompanyData({
                  ...companyData,
                  spending_limit_reset_frequency: e.target
                    .value as ModuleCompanySpendingLimitResetFrequency,
                })
              }
            >
              {Object.values(ModuleCompanySpendingLimitResetFrequency).map(
                (value) => (
                  <option key={value} value={value}>
                    {value.charAt(0).toUpperCase() + value.slice(1)}
                  </option>
                )
              )}
            </Select>
          </div>
        </form>
        <div
          className={clx(
            "grid grid-cols-2 gap-4 border-b border-lamp-line transition-all duration-300 ease-in-out",
            {
              "opacity-0 max-h-0": isEditing,
              "opacity-100 max-h-[520px] p-4": !isEditing,
            }
          )}
        >
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{t("companyName")}</Text>
            <Text className=" text-lamp-muted">{company.name}</Text>
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{t("email")}</Text>
            <Text className=" text-lamp-muted">{company.email}</Text>
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{t("phone")}</Text>
            <Text className=" text-lamp-muted">{company.phone}</Text>
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{t("companyVat")}</Text>
            <Text className=" text-lamp-muted">{company.vat_number || "-"}</Text>
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">
              {t("companyRegNumber")}
            </Text>
            <Text className=" text-lamp-muted">
              {company.registration_number || "-"}
            </Text>
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{t("iban")}</Text>
            <Text className=" text-lamp-muted">{company.iban || "-"}</Text>
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{t("isVatPayer")}</Text>
            <Text className=" text-lamp-muted">
              {company.is_vat_payer ? tc("yes") : tc("no")}
            </Text>
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{t("address")}</Text>
            <Text className=" text-lamp-muted">
              {company.address}, {company.city}, {company.state}, {company.zip},{" "}
              {company.country?.toUpperCase()}
            </Text>
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">{t("currency")}</Text>
            <Text className=" text-lamp-muted">
              {company.currency_code?.toUpperCase()} (
              {currencySymbolMap[company.currency_code!]})
            </Text>
          </div>
          <div className="flex flex-col gap-y-2">
            <Text className="font-medium text-lamp-ink">
              {tc("spendingLimitResetFrequency")}
            </Text>
            <Text className=" text-lamp-muted">
              {company.spending_limit_reset_frequency?.charAt(0).toUpperCase() +
                company.spending_limit_reset_frequency?.slice(1)}
            </Text>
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

export default CompanyCard
