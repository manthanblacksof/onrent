// Fetch wrapper for the Express API (server/), usable on both sides.
// Browser: same-origin /api, which next.config.ts rewrites to the API, so there is no CORS. Next passes the visitor IP
// in X-Forwarded-For, so the API's per-visitor rate limits still work (TRUST_PROXY=1 in server/.env).
// Server: straight to the API.
export const API_URL = typeof window === "undefined" ? `${process.env.API_ORIGIN ?? "http://localhost:4000"}/api` : "/api"

export class ApiError extends Error {
  constructor(public status: number, message: string, public issues?: { path: string; message: string }[]) {
    super(message)
  }
}

export async function api<T>(path: string, { token, json, ...init }: RequestInit & { token?: string; json?: unknown } = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (token) headers.set("Authorization", `Bearer ${token}`)
  if (json !== undefined) headers.set("Content-Type", "application/json")
  const res = await fetch(API_URL + path, { cache: "no-store", ...init, headers, body: json !== undefined ? JSON.stringify(json) : init.body })
  if (res.status === 204) return undefined as T
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    const msg = body.issues?.length ? `${body.issues[0].path || "Input"}: ${body.issues[0].message}` : body.error
    throw new ApiError(res.status, msg ?? `Request failed (${res.status})`, body.issues)
  }
  return body as T
}

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong")

// ---- Session cookies (set by actions.ts on sign-in and by proxy.ts on refresh) ----
export const ACCESS = "at"
export const REFRESH = "rt"

export function sessionCookies(s: { access_token: string; refresh_token: string; expires_at?: number }) {
  const opts = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" } as const
  const ttl = s.expires_at ? s.expires_at - Math.floor(Date.now() / 1000) - 60 : 3000 // drop the access cookie a minute early
  return [
    [ACCESS, s.access_token, { ...opts, maxAge: Math.max(ttl, 60) }],
    [REFRESH, s.refresh_token, { ...opts, maxAge: 60 * 60 * 24 * 30 }],
  ] as const
}
