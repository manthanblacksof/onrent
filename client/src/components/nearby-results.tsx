"use client"

import { useEffect, useState } from "react"
import { PropertyCard } from "@/components/property-card"
import { api } from "@/lib/api"
import type { Paged, Property } from "@/lib/catalog"
import { bboxAround, findPlace, rememberArea } from "@/lib/geo"

const RADIUS_KM = 25

/** For a search with no results: listings around the searched area, closest first. `filters` = the other filters, as API params. */
export function NearbyResults({ place, filters }: { place: string; filters: string }) {
  const [near, setNear] = useState<{ name: string; items: Property[] } | null>(null)

  useEffect(() => {
    let live = true
    async function load() {
      const at = await findPlace(place)
      if (!at || !live) return
      const u = new URLSearchParams(filters)
      u.set("bbox", bboxAround(at.lat, at.lng, RADIUS_KM))
      u.set("pageSize", "50") // ponytail: closest of the 50 newest in the box; sort by distance in the API if areas get denser
      const { items } = await api<Paged<Property>>(`/properties?${u}`)
      const kx = Math.cos((at.lat * Math.PI) / 180)
      const dist = (p: Property) => Math.hypot(p.latitude - at.lat, (p.longitude - at.lng) * kx)
      if (live && items.length) setNear({ name: at.name, items: items.sort((a, b) => dist(a) - dist(b)).slice(0, 12) })
    }
    load().catch(() => {}) // the "no match" message is already on screen
    return () => {
      live = false
    }
  }, [place, filters])

  if (!near) return null
  return (
    <div className="mt-10">
      <h2 className="text-xl font-semibold tracking-tight">Properties near {near.name}</h2>
      <p className="mb-4 text-sm text-muted-foreground">Within {RADIUS_KM} km, closest first</p>
      <div className="grid grid-cols-3 gap-x-2 gap-y-5 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-4">
        {near.items.map((p) => (
          <PropertyCard key={p.id} p={p} />
        ))}
      </div>
    </div>
  )
}

/** Notes the searched area, so the home page can show listings from there. */
export function RememberArea({ place }: { place: string }) {
  useEffect(() => rememberArea(place), [place])
  return null
}
