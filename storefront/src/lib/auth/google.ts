import { sdk } from "@/lib/config"

const BACKEND_URL =
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"
const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || ""

/**
 * Returns the Google consent-screen URL for a customer login, or null if the
 * backend has no `google` auth provider configured (env not set).
 */
export async function getGoogleLoginLocation(): Promise<string | null> {
  try {
    const result = await sdk.auth.login("customer", "google", {})
    if (typeof result === "object" && result && "location" in result) {
      return (result as { location: string }).location
    }
    return null
  } catch {
    return null
  }
}

function actorIdFromToken(token: string): string | null {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]))
    return typeof payload.actor_id === "string" ? payload.actor_id : null
  } catch {
    return null
  }
}

type CallbackResult = { token: string; created: boolean; linked: boolean }

/**
 * Completes the Google OAuth callback. Runs in the browser.
 *
 *  1. exchange `code`/`state` for a Medusa token (`sdk.auth.callback`)
 *  2. on first login, `POST /store/customers/google-link` — a custom backend
 *     route that links this Google identity to an existing customer with the
 *     same (Google-verified) email, or creates a new one
 *  3. refresh the token so it is bound to the customer actor
 */
export async function completeGoogleCallback(
  query: Record<string, string>
): Promise<CallbackResult> {
  const raw = await sdk.auth.callback("customer", "google", query)
  let token =
    typeof raw === "string" ? raw : (raw as { token?: string }).token || ""

  if (!token) {
    throw new Error("google-callback-no-token")
  }

  let created = false
  let linked = false

  if (actorIdFromToken(token) === "") {
    const linkRes = await fetch(`${BACKEND_URL}/store/customers/google-link`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(PUBLISHABLE_KEY ? { "x-publishable-api-key": PUBLISHABLE_KEY } : {}),
        authorization: `Bearer ${token}`,
      },
    })
    if (!linkRes.ok) {
      throw new Error(`google-link-failed:${linkRes.status}`)
    }
    const linkBody = (await linkRes.json()) as {
      created?: boolean
      linked?: boolean
    }
    created = !!linkBody.created
    linked = !!linkBody.linked

    const refreshRes = await fetch(`${BACKEND_URL}/auth/token/refresh`, {
      method: "POST",
      headers: {
        ...(PUBLISHABLE_KEY ? { "x-publishable-api-key": PUBLISHABLE_KEY } : {}),
        authorization: `Bearer ${token}`,
      },
    })
    if (refreshRes.ok) {
      const body = (await refreshRes.json()) as { token?: string }
      if (body.token) {
        token = body.token
      }
    }
  }

  return { token, created, linked }
}
