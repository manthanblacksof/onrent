/** Box of `km` around a point, as the search API's ?bbox=west,south,east,north. */
export function bboxAround(lat: number, lng: number, km: number) {
  const dLat = km / 111
  const dLng = km / (111 * Math.cos((lat * Math.PI) / 180))
  return [lng - dLng, lat - dLat, lng + dLng, lat + dLat].map((n) => n.toFixed(4)).join(",")
}

// Words people type around an area name; the geocoder only wants the area ("2 bhk flat in kothrud pune" → "kothrud pune")
const NOT_A_PLACE =
  /^(\d+|\d*bhk|rk|flats?|apartments?|villas?|house|houses|homes?|bungalows?|plots?|land|offices?|shops?|showroom|warehouse|penthouse|studio|rooms?|pg|hostel|co|living|furnished|cheap|best|in|at|near|nearby|around|the|for|of|to|and|with|me|my|location|area|locality|propert(y|ies)|listings?|sale|rent|rental|buy)$/i
export const placeName = (q: string) => (q.match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).filter((w) => !NOT_A_PLACE.test(w)).join(" ")

type Hit = { name: string; category: string; type: string; lat: string; lon: string }

/** Finds an Indian area or city by name. Null when it isn't a known place (roads, shops and bridges don't count). */
// ponytail: OpenStreetMap Nominatim from the visitor's browser (free, ~1 req/s), only for searches with no results. Move to a paid geocoder if traffic grows.
export async function findPlace(q: string) {
  const u = new URLSearchParams({ q, format: "jsonv2", limit: "5", countrycodes: "in", layer: "address", "accept-language": "en" })
  const r = await fetch(`https://nominatim.openstreetmap.org/search?${u}`)
  if (!r.ok) return null
  const hit = ((await r.json()) as Hit[]).find((h) => h.category === "place" || h.category === "boundary" || (h.category === "landuse" && h.type === "residential"))
  return hit ? { name: hit.name, lat: +hit.lat, lng: +hit.lon } : null
}

// ---- The area last searched in this tab; the home page shows its listings ----
export type Place = { name: string; lat: number; lng: number }
const AREA_KEY = "onrent:searched-area"

export function rememberArea(q: string) {
  try {
    if (JSON.parse(sessionStorage.getItem(AREA_KEY) ?? "null")?.q !== q) sessionStorage.setItem(AREA_KEY, JSON.stringify({ q }))
  } catch {}
}

/** Looked up once per searched area, then read from the tab's storage. */
export async function searchedArea(): Promise<Place | null> {
  try {
    const saved: { q: string; at?: Place | null } | null = JSON.parse(sessionStorage.getItem(AREA_KEY) ?? "null")
    if (!saved) return null
    if (saved.at !== undefined) return saved.at
    const at = await findPlace(saved.q)
    sessionStorage.setItem(AREA_KEY, JSON.stringify({ q: saved.q, at }))
    return at
  } catch {
    return null
  }
}
