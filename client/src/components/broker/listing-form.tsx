"use client"

import { useState, useTransition } from "react"
import { unstable_rethrow, useRouter } from "next/navigation"
import { ImagePlus, Star, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Choice } from "@/components/choice"
import { PinPicker } from "@/components/map"
import { StateCityPicker } from "@/components/state-city-picker"
import { Textarea } from "@/components/ui/textarea"
import { saveListing, uploadPhoto } from "@/lib/actions"
import { AMENITIES, CATEGORIES, PROPERTY_TYPES, isMonthly, type Category, type City, type Property } from "@/lib/catalog"
import { errorMessage } from "@/lib/api"
import { shrinkPhoto } from "@/lib/photo"
import { cn } from "@/lib/utils"

const FURNISHING = [
  { value: "UNFURNISHED", label: "Unfurnished" },
  { value: "SEMI_FURNISHED", label: "Semi-furnished" },
  { value: "FURNISHED", label: "Furnished" },
]
const POSSESSION = [
  { value: "READY_TO_MOVE", label: "Ready to move" },
  { value: "UNDER_CONSTRUCTION", label: "Under construction" },
]

// key = storage path for saved photos, random id for new ones (uploaded on submit)
type Photo = { key: string; src: string; file?: File }
const MAX_PHOTOS = 20
const MIN_PHOTOS = 4 // keep in sync with MIN_PHOTOS in server/src/schemas.ts
const INT_FIELDS = ["bhk", "bathrooms", "floor", "totalFloors"]

/** asAdmin: an admin editing someone else's listing; saves through the admin API and returns to the admin list. */
export function ListingForm({ listing, cities, asAdmin = false }: { listing?: Property; cities: City[]; asAdmin?: boolean }) {
  const router = useRouter()
  const [category, setCategory] = useState<Category>(listing?.category ?? "SALE")
  const [photos, setPhotos] = useState<Photo[]>(listing?.images.map((i) => ({ key: i.path, src: i.url })) ?? [])
  const [saving, startSaving] = useTransition()
  const [reading, startReading] = useTransition()
  // strings so the inputs can be mid-edit ("18.") without fighting the map
  const [coords, setCoords] = useState({ lat: listing ? String(listing.latitude) : "", lng: listing ? String(listing.longitude) : "" })
  const pin: [number, number] | undefined = coords.lat && coords.lng && !isNaN(+coords.lat) && !isNaN(+coords.lng) ? [+coords.lat, +coords.lng] : undefined
  const isPlot = category === "PLOT"

  function addPhotos(files: FileList | null) {
    const picked = [...(files ?? [])]
    const room = MAX_PHOTOS - photos.length
    if (picked.length > room) toast.error(`You can add up to ${MAX_PHOTOS} photos`)
    startReading(async () => {
      let unreadable = 0
      // one at a time: a phone can run out of memory decoding 20 big photos at once
      for (const original of picked.slice(0, room)) {
        const file = await shrinkPhoto(original)
        if (file) setPhotos((ps) => [...ps, { key: crypto.randomUUID(), src: URL.createObjectURL(file), file }])
        else unreadable++
      }
      if (unreadable) toast.error(`${unreadable} photo${unreadable > 1 ? "s" : ""} couldn't be read`, { description: "Use JPG, PNG or WebP. iPhone HEIC photos need converting to JPG first." })
    })
  }

  function removePhoto(p: Photo) {
    if (p.file) URL.revokeObjectURL(p.src)
    setPhotos((ps) => ps.filter((x) => x.key !== p.key))
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (photos.length < MIN_PHOTOS) return toast.error(`Add at least ${MIN_PHOTOS} photos (${photos.length} added)`)
    const f = new FormData(e.currentTarget)
    if (!f.get("propertyType")) return toast.error("Choose a property type")
    startSaving(async () => {
      try {
        await save(f)
      } catch (err) {
        unstable_rethrow(err) // redirects, e.g. a dead session
        toast.error("Couldn't save the listing", { description: errorMessage(err) }) // keep the page and everything typed
      }
    })
  }

  async function save(f: FormData) {
    // New photos first; already-saved ones keep their storage path.
    const paths: string[] = []
    for (const p of photos) {
      if (!p.file) { paths.push(p.key); continue }
      const fd = new FormData()
      fd.append("photos", p.file)
      const r = await uploadPhoto(fd)
      if (!r.ok) return void toast.error(r.error)
      paths.push(r.data.path)
      setPhotos((ps) => ps.map((x) => (x.key === p.key ? { key: r.data.path, src: r.data.url } : x))) // a retry won't re-upload
    }
    const body: Record<string, unknown> = Object.fromEntries([...f.entries()].filter(([k]) => k !== "amenities"))
    for (const k of INT_FIELDS) if (body[k] === "") delete body[k]
    body.amenities = f.getAll("amenities")
    body.images = paths
    const r = await saveListing(listing?.id ?? null, body, asAdmin)
    if (!r.ok) return void toast.error(r.error)
    toast.success(listing ? "Changes saved" : "Listing is live")
    router.push(asAdmin ? "/admin/listings" : "/broker#listings")
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <Section title="Basics" description="What are you listing?">
        <div className="space-y-2">
          <Label>Listing type</Label>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setCategory(c.value)}
                aria-pressed={category === c.value}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-sm font-medium transition",
                  category === c.value ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted"
                )}
              >
                {c.label}
              </button>
            ))}
          </div>
          <input type="hidden" name="category" value={category} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Property type">
            <Choice name="propertyType" items={PROPERTY_TYPES} defaultValue={listing?.propertyType} />
          </Field>
          <Field label="Title">
            <Input name="title" required maxLength={80} defaultValue={listing?.title} placeholder="e.g. 3 BHK Sea-facing Apartment" />
          </Field>
        </div>
        <Field label="Description">
          <Textarea
            name="description"
            rows={4}
            required
            defaultValue={listing?.description}
            placeholder="Highlight what makes this property special"
          />
        </Field>
      </Section>

      <Section title="Details" description="Specs buyers filter by">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label={`Price (₹${isMonthly(category) ? " / month" : ""})`}>
            <Input name="price" type="number" min={1} required defaultValue={listing?.price} />
          </Field>
          <Field label="Area (sq. ft.)">
            <Input name="areaSqft" type="number" min={1} required defaultValue={listing?.areaSqft} />
          </Field>
          {!isPlot && (
            <>
              <Field label="BHK">
                <Input name="bhk" type="number" min={0} max={20} defaultValue={listing?.bhk ?? undefined} />
              </Field>
              <Field label="Bathrooms">
                <Input name="bathrooms" type="number" min={0} max={20} defaultValue={listing?.bathrooms ?? undefined} />
              </Field>
              <Field label="Furnishing">
                <Choice name="furnishing" items={FURNISHING} defaultValue={listing?.furnishing ?? undefined} />
              </Field>
              <Field label="Floor">
                <div className="flex items-center gap-2">
                  <Input name="floor" type="number" min={0} placeholder="Floor" defaultValue={listing?.floor ?? undefined} />
                  <span className="text-muted-foreground">of</span>
                  <Input name="totalFloors" type="number" min={1} placeholder="Total" defaultValue={listing?.totalFloors ?? undefined} />
                </div>
              </Field>
            </>
          )}
          <Field label="Possession">
            <Choice name="possession" items={POSSESSION} defaultValue={listing?.possession ?? "READY_TO_MOVE"} />
          </Field>
        </div>
      </Section>

      <Section title="Location" description="The pin places your listing on the map view">
        <div className="space-y-1.5">
          <Label>State and city</Label>
          <StateCityPicker cities={cities} defaultState={listing?.state} defaultCity={listing?.city} required className="gap-4" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Locality">
            <Input name="locality" required defaultValue={listing?.locality} />
          </Field>
          <Field label="Address">
            <Input name="address" required defaultValue={listing?.address} />
          </Field>
        </div>
        <div className="space-y-1.5">
          <Label>Pin on map</Label>
          <PinPicker value={pin} onChange={([lat, lng]) => setCoords({ lat: String(lat), lng: String(lng) })} />
          <p className="text-xs text-muted-foreground">Click the map or drag the pin. You can also type the coordinates.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Latitude">
            <Input name="latitude" type="number" step="any" min={-90} max={90} required value={coords.lat} onChange={(e) => setCoords((c) => ({ ...c, lat: e.target.value }))} />
          </Field>
          <Field label="Longitude">
            <Input name="longitude" type="number" step="any" min={-180} max={180} required value={coords.lng} onChange={(e) => setCoords((c) => ({ ...c, lng: e.target.value }))} />
          </Field>
        </div>
      </Section>

      <Section title="Amenities">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {AMENITIES.map((a) => (
            <Label key={a} className="flex cursor-pointer items-center gap-2 rounded-lg border p-3 font-normal has-data-checked:border-primary has-data-checked:bg-primary/5">
              <Checkbox name="amenities" value={a} defaultChecked={listing?.amenities.includes(a)} />
              {a}
            </Label>
          ))}
        </div>
      </Section>

      <Section title="Photos" description={`At least ${MIN_PHOTOS} and up to ${MAX_PHOTOS} images (${photos.length} added). The first photo is the cover.`}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {photos.map((p, i) => (
            <div key={p.key} className="group relative aspect-[4/3] overflow-hidden rounded-lg bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element -- blob: previews can't go through next/image */}
              <img src={p.src} alt="" className="size-full object-cover" />
              {i === 0 ? (
                <span className="absolute bottom-2 left-2 rounded-md bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
                  Cover
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setPhotos((ps) => [p, ...ps.filter((x) => x.key !== p.key)])}
                  className="absolute bottom-2 left-2 flex items-center gap-1 rounded-md bg-background/90 px-2 py-0.5 text-xs font-medium opacity-0 shadow-card transition group-hover:opacity-100 focus:opacity-100"
                >
                  <Star className="size-3" /> Make cover
                </button>
              )}
              <button
                type="button"
                onClick={() => removePhoto(p)}
                aria-label="Remove photo"
                className="absolute top-2 right-2 grid size-7 place-items-center rounded-full bg-background/90 shadow-card transition hover:bg-background"
              >
                <X className="size-4" />
              </button>
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                addPhotos(e.dataTransfer.files)
              }}
              className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed text-sm text-muted-foreground transition hover:border-primary hover:text-primary"
            >
              <ImagePlus className="size-6" />
              Add photos
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                multiple
                className="sr-only"
                onChange={(e) => {
                  addPhotos(e.target.files)
                  e.target.value = ""
                }}
              />
            </label>
          )}
        </div>
      </Section>

      <div className="sticky bottom-0 -mx-4 flex justify-end gap-2 border-t bg-background/80 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-xl sm:border sm:shadow-card">
        <Button type="button" variant="outline" size="lg" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" size="lg" className="px-5" disabled={saving || reading}>
          {saving ? "Saving…" : reading ? "Adding photos…" : listing ? "Save changes" : "Publish listing"}
        </Button>
      </div>
    </form>
  )
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  )
}
