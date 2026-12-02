"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Search, X } from "lucide-react"
import type { Map as LMap, Marker } from "leaflet"
import "leaflet/dist/leaflet.css"
import { PropertyCard } from "@/components/property-card"
import { Button } from "@/components/ui/button"
import type { Property } from "@/lib/catalog"
import { formatPrice } from "@/lib/utils"

const INDIA: [number, number] = [22.5, 79]

// Leaflet touches `window`, so it loads in the browser only. OpenStreetMap tiles: no API key.
function useLeaflet(onReady: (L: typeof import("leaflet"), map: LMap) => void | (() => void)) {
  const el = useRef<HTMLDivElement>(null)
  const ready = useRef(onReady)
  useEffect(() => {
    let map: LMap | undefined
    let cleanup: void | (() => void)
    let dead = false
    import("leaflet").then(({ default: L }) => {
      if (dead || !el.current) return
      map = L.map(el.current, { scrollWheelZoom: false }).setView(INDIA, 4)
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map)
      cleanup = ready.current(L, map)
    })
    return () => {
      dead = true
      cleanup?.()
      map?.remove()
    }
  }, [])
  return el
}

// Zero-size icon with the label centered on the point, so the pill sizes to its text.
const pill = (L: typeof import("leaflet"), text: string, active = false) =>
  L.divIcon({
    className: "",
    iconSize: [0, 0],
    html: `<span class="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold shadow-card ${active ? "bg-foreground text-background" : "bg-primary text-primary-foreground"}">${text}</span>`,
  })

/** Search results as price pins. Click a pin for its card; "Search this area" sets ?bbox= for the API. */
export function PropertyMap({ items, bbox, baseQuery }: { items: Property[]; bbox?: string; baseQuery: string }) {
  const router = useRouter()
  const [selected, setSelected] = useState<Property>()
  const [moved, setMoved] = useState(false)
  const mapRef = useRef<LMap>(undefined)

  const el = useLeaflet((L, map) => {
    mapRef.current = map
    const markers: Marker[] = items.map((p) =>
      L.marker([p.latitude, p.longitude], { icon: pill(L, formatPrice(p.price)), keyboard: true, title: p.title })
        .addTo(map)
        .on("click", () => {
          markers.forEach((m, i) => m.setIcon(pill(L, formatPrice(items[i].price), items[i].id === p.id)))
          setSelected(p)
        })
    )
    const b = bbox?.split(",").map(Number)
    if (b?.length === 4) map.fitBounds([[b[1], b[0]], [b[3], b[2]]])
    else if (items.length) map.fitBounds(L.latLngBounds(items.map((p) => [p.latitude, p.longitude])), { padding: [40, 40], maxZoom: 14 })
    map.once("moveend", () => map.on("moveend", () => setMoved(true))) // ignore the initial fit
  })

  function searchArea() {
    const b = mapRef.current!.getBounds()
    const u = new URLSearchParams(baseQuery)
    u.delete("page")
    u.delete("pageSize")
    u.set("view", "map")
    u.set("bbox", [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()].map((n) => n.toFixed(4)).join(","))
    router.push(`/properties?${u}`)
    setMoved(false)
  }

  return (
    // isolate: Leaflet panes use z-index 400+, keep them under the sticky header
    <div className="relative isolate h-[70vh] min-h-96 overflow-hidden rounded-xl border">
      <div ref={el} className="size-full bg-muted" />
      {moved && (
        <Button onClick={searchArea} className="absolute top-3 left-1/2 z-[1000] -translate-x-1/2 shadow-float">
          <Search /> Search this area
        </Button>
      )}
      {selected && (
        <div className="absolute bottom-3 left-3 z-[1000] w-72 max-w-[calc(100%-1.5rem)]">
          <button
            onClick={() => setSelected(undefined)}
            aria-label="Close"
            className="absolute -top-2 -right-2 z-10 grid size-7 place-items-center rounded-full bg-background shadow-card"
          >
            <X className="size-4" />
          </button>
          <PropertyCard p={selected} />
        </div>
      )}
    </div>
  )
}

/** Click or drag to set coordinates. Controlled by the parent so the number inputs stay in sync. */
export function PinPicker({ value, onChange }: { value?: [number, number]; onChange: (v: [number, number]) => void }) {
  const marker = useRef<Marker>(undefined)
  const placeAt = useRef<(v: [number, number]) => void>(undefined)
  const change = useRef(onChange)
  useEffect(() => {
    change.current = onChange
  })

  const el = useLeaflet((L, map) => {
    const icon = L.divIcon({ className: "", iconSize: [0, 0], html: '<span class="absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-background bg-primary shadow-card"></span>' })
    const place = (ll: L.LatLng) => {
      const v: [number, number] = [+ll.lat.toFixed(6), +ll.lng.toFixed(6)]
      if (!marker.current) {
        marker.current = L.marker(ll, { icon, draggable: true }).addTo(map)
        marker.current.on("dragend", () => change.current(place(marker.current!.getLatLng())))
      } else marker.current.setLatLng(ll)
      return v
    }
    placeAt.current = (v) => void place(L.latLng(v))
    if (value) {
      place(L.latLng(value))
      map.setView(value, 15)
    }
    map.on("click", (e) => change.current(place(e.latlng)))
  })

  // typed coordinates move (or create) the pin
  useEffect(() => {
    if (value && !marker.current?.getLatLng().equals(value)) placeAt.current?.(value)
  }, [value])

  return (
    <div className="relative isolate h-72 overflow-hidden rounded-xl border">
      <div ref={el} className="size-full cursor-crosshair bg-muted" />
    </div>
  )
}
