import "server-only"
import { cache } from "react"
import { cacheLife, cacheTag } from "next/cache"
import { cookies } from "next/headers"
import { notFound, redirect } from "next/navigation"
import { ACCESS, api, ApiError } from "@/lib/api"
import type { Broker, CategoryCounts, City, Me, Property, Review } from "@/lib/catalog"

// ---- Session (httpOnly cookies, kept fresh by src/proxy.ts) ----
export const getToken = async () => (await cookies()).get(ACCESS)?.value

/** Current user or null. Deduped per request. Reads cookies, so call it inside a <Suspense> boundary. */
export const getMe = cache(async (): Promise<Me | null> => {
  const token = await getToken()
  if (!token) return null
  try {
    return await api<Me>("/auth/me", { token })
  } catch (e) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) return null
    throw e
  }
})

/** Authenticated API call for broker pages; a dead session goes back to login. */
export async function authed<T>(path: string, init?: Parameters<typeof api>[1]) {
  const token = await getToken()
  if (!token) redirect("/broker/logout")
  try {
    return await api<T>(path, { ...init, token })
  } catch (e) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) redirect("/broker/logout")
    throw e
  }
}

/**
 * authed() for dashboard reads, cached per session ("use cache: private": keyed by the request cookies, kept in the
 * browser router cache, never stored on the server in production) for 30 s, so moving between dashboard pages is
 * instant. Mutations in actions.ts call updateTag("dashboard") + refresh() so their own changes show right away.
 * ponytail: data from other people (new guest enquiries) can lag up to 30 s; the notification bell stays uncached.
 */
export async function authedCached<T>(path: string) {
  "use cache: private"
  cacheTag("dashboard")
  cacheLife({ stale: 30 })
  return authed<T>(path)
}

// ---- Public data: cached, invalidated by updateTag("properties") in actions.ts ----
// Every change made on the site shows at once through the tag; the "listings" times (next.config.ts) only bound view
// counts, new guest enquiries and edits made straight in the database.
// "remote" = Vercel's shared cache, for reads that happen per request: plain "use cache" memory is lost between serverless
// instances. getHome is baked into the static home page, so plain is enough there.
const orNull = <T,>(p: Promise<T>) => p.catch((e) => (e instanceof ApiError && e.status === 404 ? null : Promise.reject(e)))

export async function getHome() {
  "use cache"
  cacheLife("listings")
  cacheTag("properties")
  return api<{ recommended: Property[]; fresh: Property[]; topBuys: Property[]; cities: City[]; brokers: Broker[] }>("/home")
}

export async function searchProperties(query: string) {
  "use cache: remote"
  cacheLife("listings")
  cacheTag("properties")
  return api<{ items: Property[]; total: number; page: number; pages: number }>(`/properties?${query}`)
}

export async function getCities() {
  "use cache: remote"
  cacheLife("listings")
  cacheTag("properties")
  return api<City[]>("/cities")
}

export async function getProperty(id: string) {
  "use cache: remote"
  cacheLife("listings")
  cacheTag("properties")
  return orNull(api<Property>(`/properties/${encodeURIComponent(id)}`))
}

export async function getBroker(id: string) {
  "use cache: remote"
  cacheLife("listings")
  cacheTag("properties")
  return orNull(api<Omit<Broker, "listings"> & { listings: Property[]; byCategory: CategoryCounts; reviews: Review[] }>(`/brokers/${encodeURIComponent(id)}`))
}

/** Admin pages: signed-out users go to login, non-admins get a 404 (the API enforces the role too). */
export async function requireAdmin() {
  const me = await getMe()
  if (!me) redirect("/broker/logout")
  if (me.role !== "ADMIN") notFound()
  return me
}
