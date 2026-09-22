import Input from "@/modules/common/components/input"
import {
  compact,
  validateEmail,
  validatePhone,
  validateRequired,
} from "@/lib/util/validation"
import { B2BCart, B2BCustomer } from "@/types"
import { useTranslations } from "next-intl"
import React, { useEffect, useMemo, useState } from "react"

const ContactDetailsForm = ({
  customer,
  cart,
  onValidityChange,
}: {
  customer: B2BCustomer | null
  cart: B2BCart | null
  onValidityChange?: (valid: boolean) => void
}) => {
  const t = useTranslations("ContactDetailsForm")
  const tError = useTranslations("Validation")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [formData, setFormData] = useState<Record<string, string>>({
    email: "",
    contact_first_name: "",
    contact_last_name: "",
    contact_phone: "",
    notes: "",
  })

  const countriesInRegion = useMemo(
    () => cart?.region?.countries?.map((c) => c.iso_2),
    [cart?.region]
  )

  useEffect(() => {
    if (!cart) return

    // Auto-filled - in priority order - from the cart's own contact/shipping
    // data (a previous checkout attempt), then the logged-in customer's
    // profile, so returning customers don't have to re-type it. Still
    // editable if the order contact differs.
    setFormData((prevState) => ({
      ...prevState,
      email: cart.email || customer?.email || "",
      contact_first_name:
        cart.metadata?.contact_first_name?.toString() ||
        cart.shipping_address?.first_name ||
        customer?.first_name ||
        "",
      contact_last_name:
        cart.metadata?.contact_last_name?.toString() ||
        cart.shipping_address?.last_name ||
        customer?.last_name ||
        "",
      contact_phone:
        cart.metadata?.contact_phone?.toString() ||
        cart.shipping_address?.phone ||
        customer?.phone ||
        "",
      notes: cart.metadata?.notes?.toString() || "",
    }))
  }, [cart, customer])

  useEffect(() => {
    const nextErrors = compact({
      contact_first_name: validateRequired(formData.contact_first_name),
      contact_last_name: validateRequired(formData.contact_last_name),
      email: validateEmail(formData.email),
      contact_phone: validatePhone(formData.contact_phone),
    })
    setErrors(nextErrors)
    onValidityChange?.(Object.keys(nextErrors).length === 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData])

  const errorFor = (name: string) =>
    touched[name] && errors[name] ? tError(errors[name]) : undefined

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setTouched((prev) => ({ ...prev, [e.target.name]: true }))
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

  return (
    <div className="flex flex-col small:grid small:grid-cols-2 gap-4">
      <Input
        label={t("firstName")}
        name="contact_first_name"
        autoComplete="given-name"
        value={formData["contact_first_name"]}
        onChange={handleChange}
        onBlur={handleBlur}
        error={errorFor("contact_first_name")}
        required
        data-testid="contact-first-name-input"
      />
      <Input
        label={t("lastName")}
        name="contact_last_name"
        autoComplete="family-name"
        value={formData["contact_last_name"]}
        onChange={handleChange}
        onBlur={handleBlur}
        error={errorFor("contact_last_name")}
        required
        data-testid="contact-last-name-input"
      />
      <Input
        label={t("email")}
        name="email"
        autoComplete="email"
        value={formData["email"]}
        onChange={handleChange}
        onBlur={handleBlur}
        error={errorFor("email")}
        required
        data-testid="email-input"
      />
      <Input
        label={t("phone")}
        name="contact_phone"
        autoComplete="tel"
        value={formData["contact_phone"]}
        onChange={handleChange}
        onBlur={handleBlur}
        error={errorFor("contact_phone")}
        required
        data-testid="contact-phone-input"
      />
      <div className="col-span-2">
        <Input
          label={t("comment")}
          name="notes"
          value={formData["notes"]}
          onChange={handleChange}
          data-testid="notes-input"
          className="small:col-span-2"
        />
        <label className="text-xs italic text-lamp-muted">
          {t("commentHelp")}
        </label>
      </div>
    </div>
  )
}

export default ContactDetailsForm
