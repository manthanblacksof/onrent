"use server"

import { refresh, updateTag } from "next/cache"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { ACCESS, REFRESH, api, errorMessage, sessionCookies } from "@/lib/api"
import type { Me, Session } from "@/lib/catalog"
import { authed, getToken } from "@/lib/server"

// Actions return { error } instead of throwing: thrown messages are hidden from the client in production.
type Result<T = void> = { ok: true; data: T } | { ok: false; error: string }
async function run<T>(fn: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await fn() }
  } catch (e) {
    if (e && typeof e === "object" && "digest" in e) throw e // let redirect()/notFound() through
    return { ok: false, error: errorMessage(e) }
  }
}

async function storeSession(s: Session) {
  const jar = await cookies()
  for (const c of sessionCookies(s)) jar.set(...c)
}

/** The browser signs in against the API directly (per-IP rate limit), then hands the tokens here to become httpOnly cookies. */
export async function startSession(s: Session) {
  return run(async () => {
    const me = await api<Me>("/auth/me", { token: s.access_token }) // only store tokens the API accepts
    await storeSession(s)
    return { role: me.role } // from the API, never from the client: decides where login lands
  })
}

export async function logout() {
  const token = await getToken()
  if (token) await api("/auth/logout", { method: "POST", token }).catch(() => {})
  const jar = await cookies()
  jar.delete(ACCESS)
  jar.delete(REFRESH)
  redirect("/")
}

export async function changePassword(current: string, password: string) {
  return run(async () => {
    // the change ends every session, this one too: keep the new one or the next click lands on login
    const { session } = await authed<{ session: Session }>("/auth/change-password", { method: "POST", json: { current, password } })
    await storeSession(session)
  })
}

// ---- Listings ----
// One photo per call keeps each request under the server-action body limit (next.config.ts).
export async function uploadPhoto(form: FormData) {
  return run(async () => (await authed<{ path: string; url: string }[]>("/broker/uploads", { method: "POST", body: form }))[0])
}

/** asAdmin: an admin editing someone else's listing (PUT /admin/listings/:id). */
export async function saveListing(id: string | null, body: Record<string, unknown>, asAdmin = false) {
  return run(async () => {
    const path = asAdmin && id ? `/admin/listings/${id}` : id ? `/broker/listings/${id}` : "/broker/listings"
    const p = await authed<{ id: string }>(path, { method: id ? "PUT" : "POST", json: body })
    updateTag("properties")
    updateTag("dashboard")
    return p.id
  })
}

export async function setListingStatus(id: string, status: "ACTIVE" | "INACTIVE") {
  return run(async () => {
    await authed(`/broker/listings/${id}/status`, { method: "PATCH", json: { status } })
    updateTag("properties")
    updateTag("dashboard")
  })
}

export async function deleteListing(id: string) {
  return run(async () => {
    await authed(`/broker/listings/${id}`, { method: "DELETE" })
    updateTag("properties")
    updateTag("dashboard")
  })
}

// ---- Enquiries ----
// An enquiry counts as unread until the broker emails their details (shareDetails sets isRead).
export async function shareDetails(id: string) {
  return run(async () => {
    await authed(`/broker/inquiries/${id}/share`, { method: "POST" })
    updateTag("dashboard")
    refresh()
  })
}

// ---- Profile ----
export async function saveProfile(body: Record<string, unknown>) {
  return run(async () => {
    await authed("/auth/me", { method: "PATCH", json: body })
    updateTag("properties") // broker cards and profile pages are in the public cache
    updateTag("dashboard")
    refresh()
  })
}

// ---- Email verification (OTP) ----
export async function sendVerifyCode() {
  return run(() => authed("/auth/verify-email/send", { method: "POST" }))
}

export async function verifyEmail(code: string) {
  return run(async () => {
    await authed("/auth/verify-email", { method: "POST", json: { code } })
    updateTag("properties") // blue tick on public pages
    updateTag("dashboard")
    refresh()
  })
}

// ---- Broker reviews ----
/** The browser posts the review to the API itself (per-visitor rate limit); this just shows it on the cached profile. */
export async function reviewPosted() {
  updateTag("properties")
}

// ---- Admin ----
export async function updateUser(id: string, change: { isBlocked: boolean } | { emailVerified: boolean }) {
  return run(async () => {
    await authed(`/admin/users/${id}`, { method: "PATCH", json: change })
    updateTag("properties") // public pages: a blocked broker's listings go, the verified tick shows
    updateTag("dashboard")
    refresh()
  })
}
