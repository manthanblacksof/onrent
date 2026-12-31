"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { PropertyCard } from "@/components/property-card"
import { api } from "@/lib/api"
import type { Paged, Property } from "@/lib/catalog"
import { bboxAround, searchedArea, type Place } from "@/lib/geo"

const RADIUS_KM = 25
const PER_BROKER = 6

const visitor = () =>
  new Promise<Place | null>((resolve) => {
    if (!navigator.geolocation) return resolve(null)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ name: "you", lat: coords.latitude, lng: coords.longitude }),
      () => resolve(null),
      { timeout: 10000, maximumAge: 600000 }
    )
  })

/**
 * Homes for sale around the area last searched, else around the visitor: the latest 6 from each broker.
 * Shows `fallback` (top buys India-wide) while neither place has listings.
 */
export function NearbyBuys({ fallback }: { fallback: Property[] }) {
  const [near, setNear] = useState<{ name: string; bbox: string; items: Property[] } | null>(null)

  useEffect(() => {
    let live = true
    async function load() {
      for (const find of [searchedArea, visitor]) {
        const at = await find()
        if (!live) return
        if (!at) continue
        const bbox = bboxAround(at.lat, at.lng, RADIUS_KM)
        // pageSize: 8 brokers with 6 each; "View all" has the rest
        const r = await api<Paged<Property>>(`/properties?category=SALE&perBroker=${PER_BROKER}&pageSize=48&bbox=${bbox}`).catch(() => null)
        if (!live) return
        if (r?.items.length) return setNear({ name: at.name, bbox, items: r.items })
      }
      setNear(null)
    }
    load()
    return () => {
      live = false
    }
  }, [])

  return (
    <>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">{near && near.name !== "you" ? `Top properties to buy near ${near.name}` : "Top properties to buy in your area"}</h2>
          <p className="text-muted-foreground">{near ? "Latest from owners and brokers" : "Most-viewed homes for sale right now"}</p>
        </div>
        <Link href={near ? `/properties?category=SALE&bbox=${near.bbox}` : "/properties?category=SALE&sort=popular"} className="flex shrink-0 items-center gap-1 text-sm font-medium text-primary hover:underline">
          View all <ArrowRight className="size-4" />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
        {(near?.items ?? fallback).map((p) => (
          <PropertyCard key={p.id} p={p} />
        ))}
      </div>
    </>
  )
}
