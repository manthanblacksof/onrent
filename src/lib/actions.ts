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

/** The browser signs in against the API directly (per-IP rate limit), then hands the tokens here to become httpOnly cookies. */
export async function startSession(s: Session) {
  return run(async () => {
    await api<Me>("/auth/me", { token: s.access_token }) // only store tokens the API accepts
    const jar = await cookies()
    for (const c of sessionCookies(s)) jar.set(...c)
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

// ---- Listings ----
// One photo per call keeps each request under the server-action body limit (next.config.ts).
export async function uploadPhoto(form: FormData) {
  return run(async () => (await authed<{ path: string; url: string }[]>("/broker/uploads", { method: "POST", body: form }))[0])
}

export async function saveListing(id: string | null, body: Record<string, unknown>) {
  return run(async () => {
    const p = await authed<{ id: string }>(id ? `/broker/listings/${id}` : "/broker/listings", { method: id ? "PUT" : "POST", json: body })
    updateTag("properties")
    return p.id
  })
}

export async function setListingStatus(id: string, status: "ACTIVE" | "INACTIVE") {
  return run(async () => {
    await authed(`/broker/listings/${id}/status`, { method: "PATCH", json: { status } })
    updateTag("properties")
  })
}

export async function deleteListing(id: string) {
  return run(async () => {
    await authed(`/broker/listings/${id}`, { method: "DELETE" })
    updateTag("properties")
  })
}

// ---- Enquiries ----
export async function markRead(ids: string[]) {
  if (!ids.length) return { ok: true, data: undefined } as const
  return run(async () => {
    await authed("/broker/inquiries/read", { method: "PATCH", json: { ids } })
    refresh()
  })
}

export async function shareDetails(id: string) {
  return run(async () => {
    await authed(`/broker/inquiries/${id}/share`, { method: "POST" })
    refresh()
  })
}

// ---- Profile ----
export async function saveProfile(body: Record<string, unknown>) {
  return run(async () => {
    await authed("/auth/me", { method: "PATCH", json: body })
    updateTag("properties") // broker cards and profile pages are in the public cache
    refresh()
  })
}

// ---- Admin ----
export async function reviewListing(id: string, status: "ACTIVE" | "REJECTED", reason?: string) {
  return run(async () => {
    await authed(`/admin/listings/${id}`, { method: "PATCH", json: { status, reason } })
    updateTag("properties")
    refresh()
  })
}

export async function setBlocked(id: string, isBlocked: boolean) {
  return run(async () => {
    await authed(`/admin/users/${id}`, { method: "PATCH", json: { isBlocked } })
    updateTag("properties") // a blocked broker's listings leave public pages
    refresh()
  })
}
