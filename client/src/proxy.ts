import { NextResponse, type NextRequest } from "next/server"
import { ACCESS, REFRESH, api, sessionCookies } from "@/lib/api"
import type { Session } from "@/lib/catalog"

// Refreshes an expired access token on any page (the header shows the account everywhere), and is an optimistic
// gate for /broker/* and /admin/*. Real authorization is the API checking the token on every call.
export async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname
  let session: Session | null = null

  if (!req.cookies.has(ACCESS) && req.cookies.has(REFRESH)) {
    session = await api<{ session: Session }>("/auth/refresh", { method: "POST", json: { refresh_token: req.cookies.get(REFRESH)!.value } })
      .then((r) => r.session)
      .catch(() => null)
    if (session) req.cookies.set(ACCESS, session.access_token) // so this same render sees the new token
  }

  const signedIn = req.cookies.has(ACCESS)
  const authPage = /^\/broker\/(login|signup|forgot-password)/.test(path)
  const gated = /^\/(broker|admin)(\/|$)/.test(path) && !authPage && path !== "/broker/logout" // not /brokers/*
  const res =
    signedIn && authPage ? NextResponse.redirect(new URL("/broker", req.url))
    : !signedIn && gated ? NextResponse.redirect(new URL("/broker/login", req.url))
    : NextResponse.next({ request: req })

  if (session) for (const c of sessionCookies(session)) res.cookies.set(...c)
  else if (!signedIn && req.cookies.has(REFRESH)) res.cookies.delete(REFRESH) // refresh token was rejected
  return res
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|avif|ico)$).*)"],
}
