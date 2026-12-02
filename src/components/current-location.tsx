"use client"

import { useEffect, useState } from "react"
import Link from "next/link"

type Found = { href: string; place: string | null }

const CACHE_KEY = "onrent:near-me"
const RADIUS_KM = 10

/** Map view of a ~10 km box around the visitor (search already filters by ?bbox=west,south,east,north). */
const nearHref = (lat: number, lng: number) => {
  const dLat = RADIUS_KM / 111
  const dLng = RADIUS_KM / (111 * Math.cos((lat * Math.PI) / 180))
  const bbox = [lng - dLng, lat - dLat, lng + dLng, lat + dLat].map((n) => n.toFixed(4)).join(",")
  return `/properties?view=map&bbox=${bbox}`
}

// ponytail: OpenStreetMap Nominatim (free, ~1 req/s per site); cached per tab so each visit asks once. Move to a paid geocoder if traffic grows.
async function placeName(lat: number, lng: number): Promise<string | null> {
  const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&accept-language=en&lat=${lat}&lon=${lng}`)
  if (!r.ok) return null
  const a: Record<string, string | undefined> = (await r.json()).address ?? {}
  // Indian results mix real names ("Juhu") with civic codes ("K/W Ward", "Zone 10 Kodambakkam"): strip or skip the codes
  const area = [a.suburb, a.residential, a.neighbourhood, a.city_district, a.town, a.village]
    .map((v) => v?.replace(/^(zone|ward)\s*\d+\s*/i, "").trim())
    .find((v) => v && !/\b(ward|zone|corporation)\b/i.test(v))
  const city = a.city ?? a.town ?? a.state_district ?? a.state
  return [area, city].filter((v, i, all) => v && all.indexOf(v) === i).join(", ") || null
}

const readCache = (): Found | null => {
  try {
    return JSON.parse(sessionStorage.getItem(CACHE_KEY) ?? "null")
  } catch {
    return null
  }
}
const writeCache = (f: Found) => {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(f))
  } catch {}
}

/**
 * "near Juhu, Mumbai", linking to the map around the visitor. Falls back to "near you" while detecting or if the
 * place can't be named, and "across India" if location is blocked. With `lead`, renders only the link
 * (e.g. "· Show near Juhu, Mumbai") and nothing otherwise.
 */
export function CurrentLocation({ lead }: { lead?: string }) {
  const [state, setState] = useState<"detecting" | "denied" | Found>("detecting")

  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      async ({ coords }) => {
        // Rounded to ~1 km so the box and the cached name stay stable between fixes
        const [lat, lng] = [+coords.latitude.toFixed(2), +coords.longitude.toFixed(2)]
        const href = nearHref(lat, lng)
        const cached = readCache()
        if (cached?.href === href) return setState(cached)
        setState({ href, place: null })
        const found = { href, place: await placeName(lat, lng).catch(() => null) }
        setState(found)
        writeCache(found)
      },
      () => setState("denied"),
      { timeout: 10000, maximumAge: 600000 }
    )
  }, [])

  if (typeof state === "string") return lead ? null : <>{state === "denied" ? "across India" : "near you"}</>
  const label = `near ${state.place ?? "you"}`
  return (
    <Link href={state.href} className="underline underline-offset-4 hover:no-underline">
      {lead ? `${lead} ${label}` : label}
    </Link>
  )
}
