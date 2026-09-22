"use client"

import { signup } from "@/lib/data/customer"
import { getPostalCodeForCity } from "@/lib/data/romania-locations"
import { LOGIN_VIEW } from "@/modules/account/templates/login-template"
import CitySelect from "@/modules/checkout/components/city-select"
import ErrorMessage from "@/modules/checkout/components/error-message"
import ProvinceSelect from "@/modules/checkout/components/province-select"
import { SubmitButton } from "@/modules/checkout/components/submit-button"
import Input from "@/modules/common/components/input"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import Radio from "@/modules/common/components/radio"
import GoogleLogin from "@/modules/account/components/google-login"
import { validateRegister } from "@/lib/util/validation"
import { RadioGroup } from "@headlessui/react"
import { HttpTypes } from "@medusajs/types"
import { Checkbox, Label, Text, clx } from "@medusajs/ui"
import { useTranslations } from "next-intl"
import {
  ChangeEvent,
  FocusEvent,
  useActionState,
  useEffect,
  useMemo,
  useState,
} from "react"

type Props = {
  setCurrentView: (view: LOGIN_VIEW) => void
  regions: HttpTypes.StoreRegion[]
}

type AccountType = "individual" | "company"

interface FormData {
  email: string
  first_name: string
  last_name: string
  phone: string
  company_name: string
  password: string
  company_address: string
  company_city: string
  company_state: string
  company_zip: string
  company_country: string
  company_vat: string
  company_reg_number: string
  company_iban: string
  company_is_vat_payer: boolean
  currency_code: string
}

const initialFormData: FormData = {
  email: "",
  first_name: "",
  last_name: "",
  phone: "",
  company_name: "",
  password: "",
  company_address: "",
  company_city: "",
  company_state: "",
  company_zip: "",
  company_country: "România",
  company_vat: "",
  company_reg_number: "",
  company_iban: "",
  company_is_vat_payer: false,
  currency_code: "ron",
}

const Register = ({ setCurrentView }: Props) => {
  const t = useTranslations("Register")
  const tError = useTranslations("Validation")
  const [message, formAction] = useActionState(signup, null)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [accountType, setAccountType] = useState<AccountType>("individual")
  const [formData, setFormData] = useState<FormData>(initialFormData)
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [emailEditing, setEmailEditing] = useState(false)

  useEffect(() => {
    if (message && typeof message === "object" && message.step === "verify") {
      setEmailEditing(false)
    }
  }, [message])

  const validationErrors = useMemo(
    () => validateRegister({ account_type: accountType, ...formData }),
    [accountType, formData]
  )

  const errorFor = (name: string) =>
    touched[name] && validationErrors[name]
      ? tError(validationErrors[name])
      : undefined

  const handleBlur = (e: FocusEvent<HTMLInputElement>) => {
    setTouched((prev) => ({ ...prev, [e.target.name]: true }))
  }

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleProvinceChange = (province: string) => {
    setFormData((prev) => ({
      ...prev,
      company_state: province,
      company_city: "",
    }))
    setTouched((prev) => ({ ...prev, company_state: true }))
  }

  const handleCityChange = (city: string) => {
    setFormData((prev) => {
      const zip = getPostalCodeForCity(prev.company_state, city)
      return {
        ...prev,
        company_city: city,
        ...(zip ? { company_zip: zip } : {}),
      }
    })
    setTouched((prev) => ({ ...prev, company_city: true }))
  }

  const isCompany = accountType === "company"

  if (message && typeof message === "object" && message.step === "verify") {
    return (
      <div
        className="max-w-sm flex flex-col items-start gap-2 my-8"
        data-testid="verify-email-page"
      >
        <Text className="text-4xl text-lamp-ink text-left mb-4">
          {t("verifyEmailHeading")}
        </Text>
        <Text className="text-lamp-muted text-small-regular mb-4">
          {t.rich("verifyEmailDescription", {
            email: formData.email,
            strong: (chunks) => <strong>{chunks}</strong>,
          })}
        </Text>
        {emailEditing ? (
          <form className="w-full flex flex-col gap-y-4" action={formAction}>
            <input type="hidden" name="account_type" value={accountType} />
            {Object.entries(formData).map(([key, value]) =>
              key === "email" ? null : (
                <input key={key} type="hidden" name={key} value={String(value)} />
              )
            )}
            <Input
              label={t("email")}
              name="email"
              required
              type="email"
              autoComplete="email"
              data-testid="email-correction-input"
              className="bg-lamp-surface"
              value={formData.email}
              onChange={handleChange}
            />
            <ErrorMessage
              error={typeof message === "string" ? message : undefined}
              data-testid="verify-error"
            />
            <SubmitButton className="w-full" data-testid="resend-code-button">
              {t("resendWithNewEmail")}
            </SubmitButton>
          </form>
        ) : (
          <form className="w-full flex flex-col gap-y-4" action={formAction}>
            <input type="hidden" name="step" value="verify" />
            <input type="hidden" name="email" value={formData.email} />
            <input type="hidden" name="password" value={formData.password} />
            <input type="hidden" name="account_type" value={accountType} />
            {Object.entries(formData).map(([key, value]) =>
              key === "email" || key === "password" ? null : (
                <input key={key} type="hidden" name={key} value={String(value)} />
              )
            )}
            <Input
              label={t("verificationCode")}
              name="code"
              required
              autoComplete="one-time-code"
              data-testid="verification-code-input"
              className="bg-lamp-surface"
            />
            <ErrorMessage error={message.error} data-testid="verify-error" />
            <SubmitButton className="w-full" data-testid="verify-button">
              {t("verify")}
            </SubmitButton>
          </form>
        )}
        <button
          type="button"
          onClick={() => setEmailEditing((prev) => !prev)}
          className="underline text-small-regular text-lamp-muted"
          data-testid="toggle-email-correction"
        >
          {emailEditing ? t("backToCode") : t("wrongEmail")}
        </button>
      </div>
    )
  }

  const isValid =
    termsAccepted &&
    Object.keys(validationErrors).length === 0 &&
    !!formData.email &&
    !!formData.first_name &&
    !!formData.last_name &&
    !!formData.phone &&
    !!formData.password &&
    (!isCompany ||
      (!!formData.company_name &&
        !!formData.company_address &&
        !!formData.company_state &&
        !!formData.company_city &&
        !!formData.company_zip))

  return (
    <div
      className="max-w-sm flex flex-col items-start gap-2 my-8"
      data-testid="register-page"
    >
      <Text className="text-4xl text-lamp-ink text-left mb-4">
        {t("heading")}
      </Text>
      <form className="w-full flex flex-col" action={formAction}>
        <input type="hidden" name="account_type" value={accountType} />
        <RadioGroup
          value={accountType}
          onChange={setAccountType}
          className="flex flex-col gap-y-2 mb-4"
        >
          <RadioGroup.Option value="individual">
            <div
              className={clx(
                "flex items-center gap-x-4 text-sm text-lamp-muted cursor-pointer"
              )}
            >
              <Radio
                checked={accountType === "individual"}
                data-testid="account-type-individual-radio"
              />
              <span>{t("accountTypeIndividual")}</span>
            </div>
          </RadioGroup.Option>
          <RadioGroup.Option value="company">
            <div
              className={clx(
                "flex items-center gap-x-4 text-sm text-lamp-muted cursor-pointer"
              )}
            >
              <Radio
                checked={accountType === "company"}
                data-testid="account-type-company-radio"
              />
              <span>{t("accountTypeCompany")}</span>
            </div>
          </RadioGroup.Option>
        </RadioGroup>
        <div className="flex flex-col w-full gap-y-4">
          <Input
            label={t("email")}
            name="email"
            required
            type="email"
            autoComplete="email"
            data-testid="email-input"
            className="bg-lamp-surface"
            value={formData.email}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errorFor("email")}
          />
          <Input
            label={t("firstName")}
            name="first_name"
            required
            autoComplete="given-name"
            data-testid="first-name-input"
            className="bg-lamp-surface"
            value={formData.first_name}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errorFor("first_name")}
          />
          <Input
            label={t("lastName")}
            name="last_name"
            required
            autoComplete="family-name"
            data-testid="last-name-input"
            className="bg-lamp-surface"
            value={formData.last_name}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errorFor("last_name")}
          />
          <Input
            label={t("phone")}
            name="phone"
            required
            autoComplete="tel"
            data-testid="phone-input"
            className="bg-lamp-surface"
            value={formData.phone}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errorFor("phone")}
          />
          <div className="flex flex-col gap-y-1">
            <Input
              label={t("password")}
              name="password"
              required
              type="password"
              autoComplete="new-password"
              data-testid="password-input"
              className="bg-lamp-surface"
              value={formData.password}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errorFor("password")}
            />
            <Text className="text-lamp-muted !text-xs">
              {t("passwordRule")}
            </Text>
          </div>
          {isCompany && (
            <>
              <Input
                label={t("companyName")}
                name="company_name"
                required
                autoComplete="organization"
                data-testid="company-name-input"
                className="bg-lamp-surface"
                value={formData.company_name}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errorFor("company_name")}
              />
              <Input
                label={t("companyVat")}
                name="company_vat"
                required
                data-testid="company-vat-input"
                className="bg-lamp-surface"
                value={formData.company_vat}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errorFor("company_vat")}
              />
              <Input
                label={t("companyRegNumber")}
                name="company_reg_number"
                required
                data-testid="company-reg-number-input"
                className="bg-lamp-surface"
                value={formData.company_reg_number}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errorFor("company_reg_number")}
              />
              <Input
                label={t("companyIban")}
                name="company_iban"
                autoComplete="off"
                data-testid="company-iban-input"
                className="bg-lamp-surface"
                value={formData.company_iban}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errorFor("company_iban")}
              />
              <div className="flex items-center gap-2">
                <Checkbox
                  id="company-is-vat-payer-checkbox"
                  name="company_is_vat_payer"
                  data-testid="company-is-vat-payer-checkbox"
                  checked={formData.company_is_vat_payer}
                  onCheckedChange={(checked) =>
                    setFormData((prev) => ({
                      ...prev,
                      company_is_vat_payer: !!checked,
                    }))
                  }
                />
                <Label
                  htmlFor="company-is-vat-payer-checkbox"
                  className="text-ui-fg-base !text-xs hover:cursor-pointer !transform-none"
                >
                  {t("companyIsVatPayer")}
                </Label>
              </div>
              <Input
                label={t("companyAddress")}
                name="company_address"
                required
                autoComplete="address"
                data-testid="company-address-input"
                className="bg-lamp-surface"
                value={formData.company_address}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errorFor("company_address")}
              />
              <ProvinceSelect
                name="company_state"
                autoComplete="address-level1"
                value={formData.company_state}
                onChange={handleProvinceChange}
                required
                data-testid="company-state-select"
                placeholder={t("companyState")}
              />
              <CitySelect
                name="company_city"
                autoComplete="address-level2"
                province={formData.company_state}
                value={formData.company_city}
                onChange={handleCityChange}
                required
                data-testid="company-city-select"
                placeholder={t("companyCity")}
              />
              <Input
                label={t("companyZip")}
                name="company_zip"
                required
                autoComplete="postal-code"
                data-testid="company-zip-input"
                className="bg-lamp-surface"
                value={formData.company_zip}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errorFor("company_zip")}
              />
              <input type="hidden" name="company_country" value={formData.company_country} />
              <input type="hidden" name="currency_code" value={formData.currency_code} />
            </>
          )}
        </div>
        <div className="border-b border-lamp-line my-6" />
        <ErrorMessage
          error={typeof message === "string" ? message : undefined}
          data-testid="register-error"
        />
        <div className="flex items-center gap-2">
          <Checkbox
            name="terms"
            id="terms-checkbox"
            data-testid="terms-checkbox"
            checked={termsAccepted}
            onCheckedChange={(checked) => setTermsAccepted(!!checked)}
          ></Checkbox>
          <Label
            id="terms-label"
            className="text-ui-fg-base !text-xs hover:cursor-pointer !transform-none"
            htmlFor="terms-checkbox"
            data-testid="terms-label"
          >
            {t.rich("agreeToTerms", {
              terms: (chunks) => (
                <LocalizedClientLink
                  href="/terms-of-sale"
                  className="underline hover:text-lamp-ink"
                  target="_blank"
                >
                  {chunks}
                </LocalizedClientLink>
              ),
              privacy: (chunks) => (
                <LocalizedClientLink
                  href="/privacy-policy"
                  className="underline hover:text-lamp-ink"
                  target="_blank"
                >
                  {chunks}
                </LocalizedClientLink>
              ),
            })}
          </Label>
        </div>
        <SubmitButton
          className="w-full mt-6"
          data-testid="register-button"
          disabled={!isValid}
        >
          {t("register")}
        </SubmitButton>
      </form>
      <GoogleLogin />
      <Text className="text-lamp-muted !text-xs mt-2">
        {t("socialAccountNote")}
      </Text>
      <span className="text-center text-ui-fg-base text-small-regular mt-6">
        {t("alreadyMember")}{" "}
        <button
          onClick={() => setCurrentView(LOGIN_VIEW.LOG_IN)}
          className="underline"
        >
          {t("logIn")}
        </button>
        .
      </span>
    </div>
  )
}

export default Register
