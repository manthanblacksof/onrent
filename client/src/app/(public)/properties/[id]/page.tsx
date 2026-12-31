import { Suspense } from "react"
import Link from "next/link"
import { notFound } from "next/navigation"
import {
  BadgeCheck,
  Bath,
  BedDouble,
  Building2,
  CalendarDays,
  Check,
  Eye,
  Layers,
  MapPin,
  Ruler,
  Sofa,
  Users,
} from "lucide-react"
import { EnquiryForm } from "@/components/enquiry-form"
import { Badge } from "@/components/ui/badge"
import { PhotoCarousel } from "@/components/photo-carousel"
import { ViewPing } from "@/components/view-ping"
import { accountLabel, categoryLabel, furnishingLabel, initials, isMonthly, typeLabel } from "@/lib/catalog"
import { getProperty } from "@/lib/server"
import { formatPrice } from "@/lib/utils"

export default function PropertyPage({ params }: PageProps<"/properties/[id]">) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-8"><div className="h-72 animate-pulse rounded-xl bg-muted sm:h-[440px]" /></div>}>
      <Property params={params} />
    </Suspense>
  )
}

async function Property({ params }: Pick<PageProps<"/properties/[id]">, "params">) {
  const p = await getProperty((await params).id)
  if (!p) notFound()

  const d = 0.01
  const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${p.longitude - d},${p.latitude - d},${p.longitude + d},${p.latitude + d}&layer=mapnik&marker=${p.latitude},${p.longitude}`

  const facts = [
    p.bhk && { icon: BedDouble, label: "Bedrooms", value: `${p.bhk} BHK` },
    p.bathrooms && { icon: Bath, label: "Bathrooms", value: p.bathrooms },
    { icon: Ruler, label: "Area", value: `${p.areaSqft.toLocaleString("en-IN")} sq.ft` },
    { icon: Building2, label: "Type", value: typeLabel(p.propertyType) },
    p.furnishing && { icon: Sofa, label: "Furnishing", value: furnishingLabel(p.furnishing) },
    p.totalFloors && { icon: Layers, label: "Floor", value: p.floor ? `${p.floor} of ${p.totalFloors}` : `${p.totalFloors} floors` },
    { icon: CalendarDays, label: "Possession", value: p.possession === "READY_TO_MOVE" ? "Ready to move" : "Under construction" },
  ].filter(Boolean) as { icon: typeof Ruler; label: string; value: string | number }[]

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <ViewPing id={p.id} />
      <PhotoCarousel photos={p.images} title={p.title} />

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-8">
          {/* Title + price */}
          <div>
            <div className="flex flex-wrap gap-2">
              <Badge>{categoryLabel(p.category)}</Badge>
              <Badge variant="secondary">{typeLabel(p.propertyType)}</Badge>
            </div>
            <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div>
                <h1 className="text-3xl font-semibold tracking-tight">{p.title}</h1>
                <p className="mt-2 flex items-center gap-1 text-muted-foreground">
                  <MapPin className="size-4" /> {p.locality}, {p.city}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <Eye className="size-4" /> {p.viewCount.toLocaleString("en-IN")} visitors
                  </span>
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <Users className="size-4" /> {p.inquiryCount} enquiries
                  </span>
                </div>
              </div>
              <div className="sm:text-right">
                <p className="text-3xl font-semibold">
                  {formatPrice(p.price)}
                  {isMonthly(p.category) && <span className="text-base font-normal text-muted-foreground">/month</span>}
                </p>
                {!isMonthly(p.category) && (
                  <p className="text-sm text-muted-foreground">₹{Math.round(p.price / p.areaSqft).toLocaleString("en-IN")} per sq.ft</p>
                )}
              </div>
            </div>
          </div>

          {/* Key facts */}
          <dl className="surface grid grid-cols-2 gap-6 p-6 sm:grid-cols-4">
            {facts.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-start gap-3">
                <Icon className="mt-0.5 size-5 shrink-0 text-primary" />
                <div>
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="font-medium">{value}</dd>
                </div>
              </div>
            ))}
          </dl>

          <Section title="About this property">
            <p className="leading-relaxed text-muted-foreground">{p.description}</p>
          </Section>

          {p.amenities.length > 0 && <Section title="Amenities">
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {p.amenities.map((a) => (
                <li key={a} className="flex items-center gap-2 text-sm">
                  <Check className="size-4 text-primary" /> {a}
                </li>
              ))}
            </ul>
          </Section>}

          <Section title="Location">
            <p className="mb-3 flex items-center gap-1 text-sm text-muted-foreground">
              <MapPin className="size-4" /> {p.address}, {p.locality}, {p.city}
            </p>
            <iframe title={`Map of ${p.locality}`} src={mapSrc} loading="lazy" className="h-72 w-full rounded-xl border-0 bg-muted" />
          </Section>

        </div>

        {/* Contact */}
        <aside id="enquire" className="scroll-mt-24 lg:sticky lg:top-24 lg:self-start">
          <div className="surface space-y-5 p-6">
            <div className="flex items-center gap-3">
              <span className="grid size-12 place-items-center rounded-full bg-primary/10 font-semibold text-primary">
                {initials(p.owner.name)}
              </span>
              <div>
                <p className="flex items-center gap-1 font-medium">
                  <Link href={`/brokers/${p.owner.id}`} className="hover:underline">{p.owner.name}</Link>
                  {p.owner.emailVerified && <BadgeCheck className="size-4 fill-blue-500 text-white" aria-label="Verified" />}
                </p>
                <p className="text-sm text-muted-foreground">{[p.owner.agency, accountLabel(p.owner.accountType)].filter(Boolean).join(" · ")}</p>
              </div>
            </div>
            <div className="border-t pt-5">
              <p className="mb-3 font-medium">Enquire now</p>
              <EnquiryForm brokerId={p.owner.id} brokerName={p.owner.name} propertyId={p.id} title={p.title} />
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-4 text-xl font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  )
}
