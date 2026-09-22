import AddressSelect from "@/modules/checkout/components/address-select"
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
import { HttpTypes } from "@medusajs/types"
import { Container } from "@medusajs/ui"
import { RadioGroup } from "@headlessui/react"
import { mapKeys } from "lodash"
import { useTranslations } from "next-intl"
import React, { useEffect, useMemo, useState } from "react"

const PREFIX = "shipping_address."

const ShippingAddressForm = ({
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
    "shipping_address.first_name": "",
    "shipping_address.last_name": "",
    "shipping_address.address_1": "",
    "shipping_address.street": "",
    "shipping_address.street_number": "",
    "shipping_address.address_2": "",
    "shipping_address.block": "",
    "shipping_address.entrance": "",
    "shipping_address.floor": "",
    "shipping_address.apartment": "",
    "shipping_address.company": cart?.company?.name || "",
    "shipping_address.company_cui": "",
    "shipping_address.company_reg_com": "",
    "shipping_address.postal_code": "",
    "shipping_address.city": "",
    "shipping_address.country_code": "ro",
    "shipping_address.province": "",
    "shipping_address.phone": "",
    email: "",
  })

  const isB2BEmployee = !!customer?.employee
  const [entityType, setEntityType] = useState<"individual" | "company">(
    cart?.company?.name ? "company" : "individual"
  )
  const showCompanyField = isB2BEmployee || (!customer && entityType === "company")

  const countriesInRegion = useMemo(
    () => cart?.region?.countries?.map((c) => c.iso_2),
    [cart?.region]
  )

  // check if customer has saved addresses that are in the current region
  const addressesInRegion = useMemo(
    () =>
      customer?.addresses?.filter(
        (a) => a.country_code && countriesInRegion?.includes(a.country_code)
      ),
    [customer?.addresses, countriesInRegion]
  )

  const setFormAddress = (
    address?: HttpTypes.StoreCartAddress,
    email?: string
  ) => {
    const parts = splitStreetNumber(address?.address_1?.toString())
    const address2Parts = splitAddress2(address?.address_2?.toString())
    address &&
      setFormData((prevState: Record<string, any>) => ({
        ...prevState,
        "shipping_address.first_name": address?.first_name?.toString() || "",
        "shipping_address.last_name": address?.last_name?.toString() || "",
        "shipping_address.address_1": address?.address_1?.toString() || "",
        "shipping_address.street": parts.street,
        "shipping_address.street_number": parts.number,
        "shipping_address.address_2": address?.address_2?.toString() || "",
        "shipping_address.block": address2Parts.block,
        "shipping_address.entrance": address2Parts.entrance,
        "shipping_address.floor": address2Parts.floor,
        "shipping_address.apartment": address2Parts.apartment,
        "shipping_address.company": address?.company?.toString() || "",
        "shipping_address.company_cui":
          (address?.metadata?.cui as string)?.toString() || "",
        "shipping_address.company_reg_com":
          (address?.metadata?.reg_com as string)?.toString() || "",
        "shipping_address.postal_code": address?.postal_code?.toString() || "",
        "shipping_address.city": address?.city?.toString() || "",
        "shipping_address.country_code": "ro",
        "shipping_address.province": address?.province?.toString() || "",
        "shipping_address.phone": address?.phone?.toString() || "",
      }))

    email &&
      setFormData((prevState: Record<string, any>) => ({
        ...prevState,
        email: email.toString() || "",
      }))
  }

  useEffect(() => {
    if (cart?.shipping_address) {
      setFormAddress(cart.shipping_address)
      return
    }

    // no address on the cart yet - a logged-in customer with a saved
    // address shouldn't have to open the dropdown and pick it manually
    if (addressesInRegion?.length) {
      const defaultAddress =
        addressesInRegion.find((a) => a.is_default_shipping) ||
        addressesInRegion[0]
      setFormAddress(defaultAddress as HttpTypes.StoreCartAddress)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart, addressesInRegion])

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
      next["shipping_address.address_1"] = combineStreetNumber(
        next["shipping_address.street"],
        next["shipping_address.street_number"]
      )
      return next
    })
  }

  const handleAddress2PartChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData((prev) => {
      const next = { ...prev, [e.target.name]: e.target.value }
      next["shipping_address.address_2"] = combineAddress2({
        block: next["shipping_address.block"],
        entrance: next["shipping_address.entrance"],
        floor: next["shipping_address.floor"],
        apartment: next["shipping_address.apartment"],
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
      "shipping_address.province": province,
      "shipping_address.city": "",
    }))
    setTouched((prev) => ({ ...prev, province: true }))
  }

  const handleCityChange = (city: string) => {
    setFormData((prev) => {
      const next: Record<string, any> = { ...prev, "shipping_address.city": city }
      const zip = getPostalCodeForCity(prev["shipping_address.province"], city)
      if (zip) next["shipping_address.postal_code"] = zip
      return next
    })
    setTouched((prev) => ({ ...prev, city: true }))
  }

  return (
    <>
      {customer && (addressesInRegion?.length || 0) > 0 && (
        <Container className="mb-6 flex flex-col gap-y-4 p-5">
          <p className="text-small-regular">
            {t("savedAddressesPrompt", { name: customer.first_name ?? "" })}
          </p>
          <AddressSelect
            addresses={customer.addresses}
            addressInput={
              mapKeys(formData, (_, key) =>
                key.replace("shipping_address.", "")
              ) as HttpTypes.StoreCartAddress
            }
            onSelect={setFormAddress}
          />
        </Container>
      )}
      <div className="grid grid-cols-2 gap-4">
        <Input
          label={t("firstName")}
          name="shipping_address.first_name"
          autoComplete="given-name"
          value={formData["shipping_address.first_name"]}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errorFor("shipping_address.first_name")}
          required
          data-testid="shipping-first-name-input"
        />
        <Input
          label={t("lastName")}
          name="shipping_address.last_name"
          autoComplete="family-name"
          value={formData["shipping_address.last_name"]}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errorFor("shipping_address.last_name")}
          required
          data-testid="shipping-last-name-input"
        />
        <Input
          label={t("phone")}
          name="shipping_address.phone"
          autoComplete="tel"
          value={formData["shipping_address.phone"]}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errorFor("shipping_address.phone")}
          required
          data-testid="shipping-phone-input"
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
                  data-testid="shipping-entity-individual-radio"
                />
                <span>{t("entityIndividual")}</span>
              </div>
            </RadioGroup.Option>
            <RadioGroup.Option value="company">
              <div className="flex items-center gap-x-2 text-sm text-lamp-muted cursor-pointer">
                <Radio
                  checked={entityType === "company"}
                  data-testid="shipping-entity-company-radio"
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
              name="shipping_address.company"
              value={formData["shipping_address.company"]}
              onChange={handleChange}
              autoComplete="organization"
              data-testid="shipping-company-input"
              colSpan={2}
            />
            <Input
              label={t("companyCui")}
              name="shipping_address.company_cui"
              value={formData["shipping_address.company_cui"]}
              onChange={handleChange}
              data-testid="shipping-company-cui-input"
            />
            <Input
              label={t("companyRegCom")}
              name="shipping_address.company_reg_com"
              value={formData["shipping_address.company_reg_com"]}
              onChange={handleChange}
              data-testid="shipping-company-reg-com-input"
            />
          </>
        )}
        <input
          type="hidden"
          name="shipping_address.address_1"
          value={formData["shipping_address.address_1"] || ""}
          readOnly
        />
        <Input
          label={t("street")}
          name="shipping_address.street"
          autoComplete="address-line1"
          value={formData["shipping_address.street"]}
          onChange={handleStreetPartChange}
          onBlur={handleBlur}
          error={errorFor("shipping_address.street")}
          required
          data-testid="shipping-street-input"
        />
        <Input
          label={t("streetNumber")}
          name="shipping_address.street_number"
          autoComplete="address-line2"
          value={formData["shipping_address.street_number"]}
          onChange={handleStreetPartChange}
          onBlur={handleBlur}
          error={errorFor("shipping_address.street_number")}
          required
          data-testid="shipping-street-number-input"
        />
        <input
          type="hidden"
          name="shipping_address.address_2"
          value={formData["shipping_address.address_2"] || ""}
          readOnly
        />
        <Input
          label={t("block")}
          name="shipping_address.block"
          value={formData["shipping_address.block"]}
          onChange={handleAddress2PartChange}
          data-testid="shipping-block-input"
        />
        <Input
          label={t("entrance")}
          name="shipping_address.entrance"
          value={formData["shipping_address.entrance"]}
          onChange={handleAddress2PartChange}
          data-testid="shipping-entrance-input"
        />
        <Input
          label={t("floor")}
          name="shipping_address.floor"
          value={formData["shipping_address.floor"]}
          onChange={handleAddress2PartChange}
          data-testid="shipping-floor-input"
        />
        <Input
          label={t("apartment")}
          name="shipping_address.apartment"
          value={formData["shipping_address.apartment"]}
          onChange={handleAddress2PartChange}
          data-testid="shipping-apartment-input"
        />
        <Input
          label={t("postalCode")}
          name="shipping_address.postal_code"
          autoComplete="postal-code"
          value={formData["shipping_address.postal_code"]}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errorFor("shipping_address.postal_code")}
          required
          data-testid="shipping-postal-code-input"
          colSpan={2}
        />
        <div className="grid small:grid-cols-3 grid-cols-2 gap-4 col-span-2">
          <ProvinceSelect
            name="shipping_address.province"
            autoComplete="address-level1"
            value={formData["shipping_address.province"]}
            onChange={handleProvinceChange}
            required
            data-testid="shipping-province-select"
          />
          <CitySelect
            name="shipping_address.city"
            autoComplete="address-level2"
            province={formData["shipping_address.province"]}
            value={formData["shipping_address.city"]}
            onChange={handleCityChange}
            required
            data-testid="shipping-city-select"
          />
          <RomaniaCountrySelect
            className="col-span-2"
            name="shipping_address.country_code"
            data-testid="shipping-country-select"
          />
        </div>
      </div>
    </>
  )
}

export default ShippingAddressForm
