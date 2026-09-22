import CitySelect from "@/modules/checkout/components/city-select"
import RomaniaCountrySelect from "@/modules/checkout/components/country-select/romania-select"
import ProvinceSelect from "@/modules/checkout/components/province-select"
import Input from "@/modules/common/components/input"
import Radio from "@/modules/common/components/radio"
import { validateAddress } from "@/lib/util/validation"
import {
  combineAddress2,
  combineStreetNumber,
  splitAddress2,
  splitStreetNumber,
} from "@/lib/util/address"
import { getPostalCodeForCity } from "@/lib/data/romania-locations"
import { B2BCart, B2BCustomer } from "@/types"
import { RadioGroup } from "@headlessui/react"
import { useTranslations } from "next-intl"
import React, { useEffect, useState } from "react"

const PREFIX = "billing_address."

const BillingAddressForm = ({
  customer,
  cart,
  onValidityChange,
}: {
  customer: B2BCustomer | null
  cart: B2BCart | null
  onValidityChange?: (valid: boolean) => void
}) => {
  const t = useTranslations("AddressForm")
  const tError = useTranslations("Validation")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [formData, setFormData] = useState<Record<string, any>>({
    "billing_address.first_name": "",
    "billing_address.last_name": "",
    "billing_address.address_1": "",
    "billing_address.street": "",
    "billing_address.street_number": "",
    "billing_address.address_2": "",
    "billing_address.block": "",
    "billing_address.entrance": "",
    "billing_address.floor": "",
    "billing_address.apartment": "",
    "billing_address.company": cart?.company?.name || "",
    "billing_address.company_cui": "",
    "billing_address.company_reg_com": "",
    "billing_address.postal_code": "",
    "billing_address.city": "",
    "billing_address.country_code": "ro",
    "billing_address.province": "",
    "billing_address.phone": "",
  })

  const isB2BEmployee = !!customer?.employee
  const [entityType, setEntityType] = useState<"individual" | "company">(
    cart?.company?.name ? "company" : "individual"
  )
  const showCompanyField = isB2BEmployee || (!customer && entityType === "company")

  useEffect(() => {
    if (cart?.billing_address) {
      const parts = splitStreetNumber(cart.billing_address.address_1)
      const address2Parts = splitAddress2(cart.billing_address.address_2)
      setFormData({
        "billing_address.first_name": cart.billing_address.first_name || "",
        "billing_address.last_name": cart.billing_address.last_name || "",
        "billing_address.address_1": cart.billing_address.address_1 || "",
        "billing_address.street": parts.street,
        "billing_address.street_number": parts.number,
        "billing_address.address_2": cart.billing_address.address_2 || "",
        "billing_address.block": address2Parts.block,
        "billing_address.entrance": address2Parts.entrance,
        "billing_address.floor": address2Parts.floor,
        "billing_address.apartment": address2Parts.apartment,
        "billing_address.company": cart.billing_address.company || "",
        "billing_address.company_cui":
          (cart.billing_address.metadata?.cui as string) || "",
        "billing_address.company_reg_com":
          (cart.billing_address.metadata?.reg_com as string) || "",
        "billing_address.postal_code": cart.billing_address.postal_code || "",
        "billing_address.city": cart.billing_address.city || "",
        "billing_address.country_code": "ro",
        "billing_address.province": cart.billing_address.province || "",
        "billing_address.phone": cart.billing_address.phone || "",
      })
    }
  }, [cart?.billing_address])

  const fieldKey = (name: string) => name.replace(PREFIX, "")

  useEffect(() => {
    const nextErrors = validateAddress(
      {
        first_name: formData[`${PREFIX}first_name`],
        last_name: formData[`${PREFIX}last_name`],
        street: formData[`${PREFIX}street`],
        street_number: formData[`${PREFIX}street_number`],
        postal_code: formData[`${PREFIX}postal_code`],
        city: formData[`${PREFIX}city`],
        province: formData[`${PREFIX}province`],
        country_code: formData[`${PREFIX}country_code`],
        phone: formData[`${PREFIX}phone`],
      },
      { splitStreet: true }
    )
    setErrors(nextErrors)
    onValidityChange?.(Object.keys(nextErrors).length === 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData])

  const handleStreetPartChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData((prev) => {
      const next = { ...prev, [e.target.name]: e.target.value }
      next["billing_address.address_1"] = combineStreetNumber(
        next["billing_address.street"],
        next["billing_address.street_number"]
      )
      return next
    })
  }

  const handleAddress2PartChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData((prev) => {
      const next = { ...prev, [e.target.name]: e.target.value }
      next["billing_address.address_2"] = combineAddress2({
        block: next["billing_address.block"],
        entrance: next["billing_address.entrance"],
        floor: next["billing_address.floor"],
        apartment: next["billing_address.apartment"],
      })
      return next
    })
  }

  const errorFor = (name: string) => {
    const key = fieldKey(name)
    return touched[key] && errors[key] ? tError(errors[key]) : undefined
  }

  const handleBlur = (
    e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setTouched((prev) => ({ ...prev, [fieldKey(e.target.name)]: true }))
  }

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLInputElement | HTMLSelectElement
    >
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const handleProvinceChange = (province: string) => {
    setFormData((prev) => ({
      ...prev,
      "billing_address.province": province,
      "billing_address.city": "",
    }))
    setTouched((prev) => ({ ...prev, province: true }))
  }

  const handleCityChange = (city: string) => {
    setFormData((prev) => {
      const next: Record<string, any> = { ...prev, "billing_address.city": city }
      const zip = getPostalCodeForCity(prev["billing_address.province"], city)
      if (zip) next["billing_address.postal_code"] = zip
      return next
    })
    setTouched((prev) => ({ ...prev, city: true }))
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        <Input
          label={t("firstName")}
          name="billing_address.first_name"
          autoComplete="given-name"
          value={formData["billing_address.first_name"]}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errorFor("billing_address.first_name")}
          required
          data-testid="billing-first-name-input"
        />
        <Input
          label={t("lastName")}
          name="billing_address.last_name"
          autoComplete="family-name"
          value={formData["billing_address.last_name"]}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errorFor("billing_address.last_name")}
          required
          data-testid="billing-last-name-input"
        />
        <Input
          label={t("phone")}
          name="billing_address.phone"
          autoComplete="tel"
          value={formData["billing_address.phone"]}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errorFor("billing_address.phone")}
          required
          data-testid="billing-phone-input"
          colSpan={2}
        />
        {!customer && (
          <RadioGroup
            value={entityType}
            onChange={setEntityType}
            className="col-span-2 flex gap-x-6"
          >
            <RadioGroup.Option value="individual">
              <div className="flex items-center gap-x-2 text-sm text-lamp-muted cursor-pointer">
                <Radio
                  checked={entityType === "individual"}
                  data-testid="billing-entity-individual-radio"
                />
                <span>{t("entityIndividual")}</span>
              </div>
            </RadioGroup.Option>
            <RadioGroup.Option value="company">
              <div className="flex items-center gap-x-2 text-sm text-lamp-muted cursor-pointer">
                <Radio
                  checked={entityType === "company"}
                  data-testid="billing-entity-company-radio"
                />
                <span>{t("entityCompany")}</span>
              </div>
            </RadioGroup.Option>
          </RadioGroup>
        )}
        {showCompanyField && (
          <>
            <Input
              label={t("companyName")}
              name="billing_address.company"
              value={formData["billing_address.company"]}
              onChange={handleChange}
              autoComplete="organization"
              data-testid="billing-company-input"
              colSpan={2}
            />
            <Input
              label={t("companyCui")}
              name="billing_address.company_cui"
              value={formData["billing_address.company_cui"]}
              onChange={handleChange}
              data-testid="billing-company-cui-input"
            />
            <Input
              label={t("companyRegCom")}
              name="billing_address.company_reg_com"
              value={formData["billing_address.company_reg_com"]}
              onChange={handleChange}
              data-testid="billing-company-reg-com-input"
            />
          </>
        )}
        <input
          type="hidden"
          name="billing_address.address_1"
          value={formData["billing_address.address_1"] || ""}
          readOnly
        />
        <Input
          label={t("street")}
          name="billing_address.street"
          autoComplete="address-line1"
          value={formData["billing_address.street"]}
          onChange={handleStreetPartChange}
          onBlur={handleBlur}
          error={errorFor("billing_address.street")}
          required
          data-testid="billing-street-input"
        />
        <Input
          label={t("streetNumber")}
          name="billing_address.street_number"
          autoComplete="address-line2"
          value={formData["billing_address.street_number"]}
          onChange={handleStreetPartChange}
          onBlur={handleBlur}
          error={errorFor("billing_address.street_number")}
          required
          data-testid="billing-street-number-input"
        />
        <input
          type="hidden"
          name="billing_address.address_2"
          value={formData["billing_address.address_2"] || ""}
          readOnly
        />
        <Input
          label={t("block")}
          name="billing_address.block"
          value={formData["billing_address.block"]}
          onChange={handleAddress2PartChange}
          data-testid="billing-block-input"
        />
        <Input
          label={t("entrance")}
          name="billing_address.entrance"
          value={formData["billing_address.entrance"]}
          onChange={handleAddress2PartChange}
          data-testid="billing-entrance-input"
        />
        <Input
          label={t("floor")}
          name="billing_address.floor"
          value={formData["billing_address.floor"]}
          onChange={handleAddress2PartChange}
          data-testid="billing-floor-input"
        />
        <Input
          label={t("apartment")}
          name="billing_address.apartment"
          value={formData["billing_address.apartment"]}
          onChange={handleAddress2PartChange}
          data-testid="billing-apartment-input"
        />
        <Input
          label={t("postalCode")}
          name="billing_address.postal_code"
          autoComplete="postal-code"
          value={formData["billing_address.postal_code"]}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errorFor("billing_address.postal_code")}
          required
          data-testid="billing-postal-code-input"
          colSpan={2}
        />
        <div className="grid small:grid-cols-3 grid-cols-2 gap-4 col-span-2">
          <ProvinceSelect
            name="billing_address.province"
            autoComplete="address-level1"
            value={formData["billing_address.province"]}
            onChange={handleProvinceChange}
            required
            data-testid="billing-province-select"
          />
          <CitySelect
            name="billing_address.city"
            autoComplete="address-level2"
            province={formData["billing_address.province"]}
            value={formData["billing_address.city"]}
            onChange={handleCityChange}
            required
            data-testid="billing-city-select"
          />
          <RomaniaCountrySelect
            name="billing_address.country_code"
            data-testid="billing-country-select"
          />
        </div>
      </div>
    </>
  )
}

export default BillingAddressForm
