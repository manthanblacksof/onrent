"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { PropertyCard } from "@/components/property-card"
import { api } from "@/lib/api"
import type { Paged, Property } from "@/lib/catalog"

const RADIUS_KM = 25

/** Most-viewed homes for sale within ~25 km of the visitor; shows `fallback` (top buys India-wide) until/unless location gives results. */
export function NearbyBuys({ fallback }: { fallback: Property[] }) {
  const [items, setItems] = useState(fallback)
  const [near, setNear] = useState(false)

  useEffect(() => {
    let live = true
    navigator.geolocation?.getCurrentPosition(
      async ({ coords: { latitude: lat, longitude: lng } }) => {
        const dLat = RADIUS_KM / 111
        const dLng = RADIUS_KM / (111 * Math.cos((lat * Math.PI) / 180))
        const bbox = [lng - dLng, lat - dLat, lng + dLng, lat + dLat].map((n) => n.toFixed(4)).join(",")
        const r = await api<Paged<Property>>(`/properties?category=SALE&sort=popular&pageSize=4&bbox=${bbox}`).catch(() => null)
        if (live && r?.items.length) {
          setItems(r.items)
          setNear(true)
        }
      },
      () => {},
      { timeout: 10000, maximumAge: 600000 }
    )
    return () => {
      live = false
    }
  }, [])

  return (
    <>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Top properties to buy in your area</h2>
          <p className="text-muted-foreground">{near ? "Most-viewed homes for sale near you" : "Most-viewed homes for sale right now"}</p>
        </div>
        <Link href="/properties?category=SALE&sort=popular" className="flex items-center gap-1 text-sm font-medium text-primary hover:underline">
          View all <ArrowRight className="size-4" />
        </Link>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((p) => (
          <PropertyCard key={p.id} p={p} />
        ))}
      </div>
    </>
  )
}
