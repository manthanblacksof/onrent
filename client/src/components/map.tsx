"use client"

import { useEffect, useRef } from "react"
import type { Map as LMap, Marker } from "leaflet"
import "leaflet/dist/leaflet.css"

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
