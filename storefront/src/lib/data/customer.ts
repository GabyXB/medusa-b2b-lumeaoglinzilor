"use server"

import { sdk } from "@/lib/config"
import medusaError from "@/lib/util/medusa-error"
import { PASSWORD_ERROR_RO, isValidPassword } from "@/lib/util/password-policy"
import { combineStreetNumber } from "@/lib/util/address"
import { B2BCustomer } from "@/types/global"
import { HttpTypes } from "@medusajs/types"
import { revalidateTag } from "next/cache"
import { redirect } from "next/navigation"
import { retrieveCart, updateCart } from "./cart"
import { createCompany, createEmployee } from "./companies"
import {
  getAuthHeaders,
  getCacheOptions,
  getCacheTag,
  getCartId,
  removeAuthToken,
  removeCartId,
  setAuthToken,
} from "./cookies"

export const retrieveCustomer = async (): Promise<B2BCustomer | null> => {
  const authHeaders = await getAuthHeaders()

  if (!authHeaders) return null

  const headers = {
    ...authHeaders,
  }

  const next = {
    ...(await getCacheOptions("customers")),
  }

  return await sdk.client
    .fetch<{ customer: B2BCustomer }>(`/store/customers/me`, {
      method: "GET",
      query: {
        fields: "*employee, *orders, *addresses",
      },
      headers,
      next,
    })
    .then(({ customer }) => customer as B2BCustomer)
    .catch(() => null)
}

export const getVerificationStatus = async (): Promise<boolean> => {
  const authHeaders = await getAuthHeaders()

  if (!authHeaders) return true

  return await sdk.client
    .fetch<{ verified: boolean }>(`/store/customers/me/verification-status`, {
      method: "GET",
      headers: { ...authHeaders },
      cache: "no-store",
    })
    .then(({ verified }) => verified)
    .catch(() => true)
}

export async function resendVerificationCode(email: string, password: string) {
  try {
    const result = await sdk.auth.login("customer", "emailpass", {
      email,
      password,
    })

    const token = typeof result === "string" ? result : (result as any).token

    await sdk.auth.verification.request(
      { entity_id: email, entity_type: "email", code_provider: "email-code" },
      { authorization: `Bearer ${token}` }
    )

    return { success: true, error: null }
  } catch (error: any) {
    return { success: false, error: error.toString() }
  }
}

export async function confirmAccountVerification(
  _currentState: unknown,
  formData: FormData
) {
  const code = formData.get("code") as string

  try {
    await sdk.auth.verification.confirm({ code, code_provider: "email-code" })
  } catch (error: any) {
    return { success: false, error: error.toString() }
  }

  const cacheTag = await getCacheTag("customers")
  revalidateTag(cacheTag)

  return { success: true, error: null }
}

export async function resendAccountVerificationCode(email: string) {
  const authHeaders = await getAuthHeaders()

  if (!authHeaders) {
    return { success: false, error: "Not authenticated." }
  }

  try {
    await sdk.auth.verification.request(
      { entity_id: email, entity_type: "email", code_provider: "email-code" },
      authHeaders
    )
    return { success: true, error: null }
  } catch (error: any) {
    return { success: false, error: error.toString() }
  }
}

export const updateCustomer = async (body: HttpTypes.StoreUpdateCustomer) => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  const updateRes = await sdk.store.customer
    .update(body, {}, headers)
    .then(({ customer }) => customer)
    .catch(medusaError)

  const cacheTag = await getCacheTag("customers")
  revalidateTag(cacheTag)

  return updateRes
}

async function finishSignup(
  email: string,
  password: string,
  isCompany: boolean,
  companyForm: {
    name: string
    email: string
    phone: string
    address: string
    city: string
    state: string
    zip: string
    country: string
    currency_code: string
    vat_number: string
    registration_number: string
    iban: string
    is_vat_payer: boolean
  }
) {
  const loginResult = await sdk.auth.login("customer", "emailpass", {
    email,
    password,
  })

  if (typeof loginResult !== "string") {
    // Should not happen right after a successful confirm, but guard anyway.
    return {
      step: "verify" as const,
      email,
      error: "Verificarea nu a fost finalizată. Încearcă din nou.",
    }
  }

  setAuthToken(loginResult)

  const createdCustomer = await retrieveCustomer()

  let createdCompany
  let createdEmployee

  if (isCompany && createdCustomer) {
    createdCompany = await createCompany(companyForm)

    createdEmployee = await createEmployee({
      company_id: createdCompany?.id as string,
      customer_id: createdCustomer.id,
      is_admin: true,
      spending_limit: 0,
    }).catch((err) => {
      console.log("error creating employee", err)
    })
  }

  const cacheTag = await getCacheTag("customers")
  revalidateTag(cacheTag)

  await transferCart()

  return {
    customer: createdCustomer,
    company: createdCompany,
    employee: createdEmployee,
  }
}

export async function signup(_currentState: unknown, formData: FormData) {
  const step = (formData.get("step") as string) || "register"
  const email = formData.get("email") as string
  const password = formData.get("password") as string
  const accountType = formData.get("account_type") as string
  const isCompany = accountType === "company"

  const companyForm = {
    name: formData.get("company_name") as string,
    email,
    phone: formData.get("company_phone") as string,
    address: formData.get("company_address") as string,
    city: formData.get("company_city") as string,
    state: formData.get("company_state") as string,
    zip: formData.get("company_zip") as string,
    country: formData.get("company_country") as string,
    currency_code: formData.get("currency_code") as string,
    vat_number: formData.get("company_vat") as string,
    registration_number: formData.get("company_reg_number") as string,
    iban: formData.get("company_iban") as string,
    is_vat_payer: formData.get("company_is_vat_payer") === "true",
  }

  if (step === "verify") {
    const code = formData.get("code") as string

    try {
      await sdk.auth.verification.confirm({
        code,
        code_provider: "email-code",
      })
    } catch (error: any) {
      return { step: "verify" as const, email, error: error.toString() }
    }

    try {
      return await finishSignup(email, password, isCompany, companyForm)
    } catch (error: any) {
      console.log("error", error)
      return error.toString()
    }
  }

  const customerForm = {
    email,
    first_name: formData.get("first_name") as string,
    last_name: formData.get("last_name") as string,
    phone: formData.get("phone") as string,
    company_name: formData.get("company_name") as string,
  }

  if (!isValidPassword(password)) {
    return PASSWORD_ERROR_RO
  }

  try {
    const token = await sdk.auth.register("customer", "emailpass", {
      email: customerForm.email,
      password: password,
    })

    const customHeaders = { authorization: `Bearer ${token}` }

    await sdk.store.customer.create(customerForm, {}, customHeaders)

    await sdk.auth.verification.request(
      { entity_id: email, entity_type: "email", code_provider: "email-code" },
      customHeaders
    )

    return { step: "verify" as const, email, error: null }
  } catch (error: any) {
    console.log("error", error)
    return error.toString()
  }
}

async function completeLogin(email: string) {
  const [customerCacheTag, productsCacheTag, cartsCacheTag] =
    await Promise.all([
      getCacheTag("customers"),
      getCacheTag("products"),
      getCacheTag("carts"),
    ])

  revalidateTag(customerCacheTag)

  const customer = await retrieveCustomer()
  const cart = await retrieveCart()

  if (customer?.employee?.company_id) {
    await updateCart({
      metadata: {
        ...cart?.metadata,
        company_id: customer.employee.company_id,
      },
    })
  }

  revalidateTag(productsCacheTag)
  revalidateTag(cartsCacheTag)
}

export async function login(_currentState: unknown, formData: FormData) {
  const email = formData.get("email") as string
  const password = formData.get("password") as string

  try {
    const result = await sdk.auth.login("customer", "emailpass", {
      email,
      password,
    })

    if (typeof result !== "string") {
      return "Autentificare eșuată."
    }

    setAuthToken(result)
    await completeLogin(email)
  } catch (error: any) {
    return error.toString()
  }

  try {
    await transferCart()
  } catch (error: any) {
    return error.toString()
  }
}

/**
 * Finalises a Google OAuth login on the server: the browser has already
 * exchanged the OAuth code for a native Medusa customer token (see
 * `@/lib/auth/google`) and hands it here. We persist it in `_medusa_jwt` and run
 * the same post-login steps as the email/password flow.
 */
export async function setGoogleSession(token: string) {
  if (!token) {
    return { success: false, error: "Missing token." }
  }

  await setAuthToken(token)

  try {
    await completeLogin("")
    await transferCart()
  } catch (error: any) {
    console.error("[google-login] setGoogleSession failed after cookie set:", error)
    return { success: false, error: error.toString() }
  }

  return { success: true, error: null }
}

export async function requestPasswordReset(
  _currentState: unknown,
  formData: FormData
) {
  const email = formData.get("email") as string

  try {
    await sdk.auth.resetPassword("customer", "emailpass", {
      identifier: email,
    })
  } catch (error: any) {
    // Don't leak whether the email exists.
  }

  return { success: true }
}

export async function resetPassword(
  _currentState: unknown,
  formData: FormData
) {
  const token = formData.get("token") as string
  const password = formData.get("password") as string

  if (!token) {
    return { success: false, error: "Link invalid sau expirat." }
  }

  if (!isValidPassword(password)) {
    return { success: false, error: PASSWORD_ERROR_RO }
  }

  try {
    await sdk.auth.updateProvider(
      "customer",
      "emailpass",
      { password },
      token
    )
  } catch (error: any) {
    return { success: false, error: error.toString() }
  }

  return { success: true, error: null }
}

// --- Password change for a logged-in customer (task 24, Partea A) -------------
//
// Medusa 2.19 hardened `POST /auth/customer/emailpass/update` to only accept
// single-use reset tokens (see `validate-token.js`: `token.purpose !== "reset"`).
// A session bearer token is rejected, so an in-place "current -> new" change is
// not possible without a custom backend route (deferred to Partea B). For now
// the storefront just triggers the existing email reset flow.

export async function sendMyPasswordResetLink() {
  const customer = await retrieveCustomer()

  if (customer?.email) {
    try {
      await sdk.auth.resetPassword("customer", "emailpass", {
        identifier: customer.email,
      })
    } catch {
      // Don't leak whether the email exists.
    }
  }

  return { success: true }
}

export async function deleteAccount(password: string) {
  const authHeaders = await getAuthHeaders()

  if (!authHeaders) {
    return { success: false, error: "Not authenticated." }
  }

  try {
    await sdk.client.fetch(`/store/customers/me`, {
      method: "DELETE",
      headers: { ...authHeaders },
      body: { password },
    })
  } catch (error: any) {
    return { success: false, error: error.toString() }
  }

  await sdk.auth.logout().catch(() => {})
  removeAuthToken()
  await removeCartId()

  const [authCacheTag, customerCacheTag] = await Promise.all([
    getCacheTag("auth"),
    getCacheTag("customers"),
  ])
  revalidateTag(authCacheTag)
  revalidateTag(customerCacheTag)

  return { success: true, error: null }
}

export async function signout(countryCode: string, customerId: string) {
  await sdk.auth.logout()
  removeAuthToken()

  // remove next line if want the cart to persist after logout
  await removeCartId()

  const [authCacheTag, customerCacheTag, productsCacheTag, cartsCacheTag] =
    await Promise.all([
      getCacheTag("auth"),
      getCacheTag("customers"),
      getCacheTag("products"),
      getCacheTag("carts"),
    ])

  revalidateTag(authCacheTag)
  revalidateTag(customerCacheTag)
  revalidateTag(productsCacheTag)
  revalidateTag(cartsCacheTag)

  redirect(`/${countryCode}/account`)
}

export async function transferCart() {
  const cartId = await getCartId()

  if (!cartId) {
    return
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  await sdk.store.cart.transferCart(cartId, {}, headers)

  const cartCacheTag = await getCacheTag("carts")

  revalidateTag(cartCacheTag)
}

export const addCustomerAddress = async (
  _currentState: unknown,
  formData: FormData
): Promise<any> => {
  const address = {
    first_name: formData.get("first_name") as string,
    last_name: formData.get("last_name") as string,
    company: formData.get("company") as string,
    address_1: combineStreetNumber(
      formData.get("street") as string,
      formData.get("street_number") as string
    ),
    address_2: formData.get("address_2") as string,
    city: formData.get("city") as string,
    postal_code: formData.get("postal_code") as string,
    province: formData.get("province") as string,
    country_code: formData.get("country_code") as string,
    phone: formData.get("phone") as string,
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.store.customer
    .createAddress(address, {}, headers)
    .then(async () => {
      const cacheTag = await getCacheTag("customers")
      revalidateTag(cacheTag)
      return { success: true, error: null }
    })
    .catch((err) => {
      return { success: false, error: err.toString() }
    })
}

export const deleteCustomerAddress = async (
  addressId: string
): Promise<void> => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  await sdk.store.customer
    .deleteAddress(addressId, headers)
    .then(async () => {
      const cacheTag = await getCacheTag("customers")
      revalidateTag(cacheTag)
      return { success: true, error: null }
    })
    .catch((err) => {
      return { success: false, error: err.toString() }
    })
}

export const updateCustomerAddress = async (
  currentState: Record<string, unknown>,
  formData: FormData
): Promise<any> => {
  const addressId = currentState.addressId as string

  const address = {
    first_name: formData.get("first_name") as string,
    last_name: formData.get("last_name") as string,
    company: formData.get("company") as string,
    address_1: combineStreetNumber(
      formData.get("street") as string,
      formData.get("street_number") as string
    ),
    address_2: formData.get("address_2") as string,
    city: formData.get("city") as string,
    postal_code: formData.get("postal_code") as string,
    province: formData.get("province") as string,
    country_code: formData.get("country_code") as string,
    phone: formData.get("phone") as string,
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.store.customer
    .updateAddress(addressId, address, {}, headers)
    .then(async () => {
      const cacheTag = await getCacheTag("customers")
      revalidateTag(cacheTag)
      return { success: true, error: null }
    })
    .catch((err) => {
      return { success: false, error: err.toString() }
    })
}
