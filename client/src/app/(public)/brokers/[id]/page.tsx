import { Suspense } from "react"
import Image from "next/image"
import { notFound } from "next/navigation"
import { BadgeCheck, MapPin, MessageSquare } from "lucide-react"
import { BrokerReviews, Stars } from "@/components/broker-reviews"
import { CategoryBreakdown } from "@/components/category-breakdown"
import { EnquiryForm } from "@/components/enquiry-form"
import { PropertyCard } from "@/components/property-card"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { accountLabel, initials } from "@/lib/catalog"
import { getBroker } from "@/lib/server"

export default function BrokerProfilePage({ params }: PageProps<"/brokers/[id]">) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-12"><div className="surface h-48 animate-pulse" /></div>}>
      <Profile params={params} />
    </Suspense>
  )
}

async function Profile({ params }: Pick<PageProps<"/brokers/[id]">, "params">) {
  const b = await getBroker((await params).id)
  if (!b) notFound()
  const { listings } = b

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <div className="surface flex flex-col items-center gap-6 p-6 text-center sm:flex-row sm:p-8 sm:text-left">
        <div className="relative grid size-28 shrink-0 place-items-center overflow-hidden rounded-full bg-primary/10 text-3xl font-semibold text-primary">
          {b.avatarUrl ? <Image src={b.avatarUrl} alt={b.name} fill sizes="112px" priority className="object-cover" /> : initials(b.name)}
        </div>
        <div className="flex-1">
          <h1 className="flex items-center justify-center gap-2 text-2xl font-semibold tracking-tight sm:justify-start">
            {b.name} {b.emailVerified && <BadgeCheck className="size-5 fill-blue-500 text-white" aria-label="Verified" />}
          </h1>
          <p className="text-muted-foreground">{[b.agency, accountLabel(b.accountType)].filter(Boolean).join(" · ")}</p>
          {b.city && (
            <p className="mt-2 flex items-center justify-center gap-1 text-sm text-muted-foreground sm:justify-start">
              <MapPin className="size-4" /> {b.city}
            </p>
          )}
          <dl className="mt-5 flex justify-center gap-8 text-sm sm:justify-start">
            {[
              {
                label: `${b.reviewCount} review${b.reviewCount === 1 ? "" : "s"}`,
                value: b.rating ? <span className="flex items-center gap-2">{b.rating.toFixed(1)} <Stars value={b.rating} /></span> : "New",
              },
              { label: "Listings", value: Object.values(b.byCategory).reduce((a, n) => a + (n ?? 0), 0) },
              ...(b.accountType === "OWNER" ? [] : [{ label: "Years", value: b.experienceYears }]),
            ].map(({ label, value }) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-xl font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <Sheet>
          <SheetTrigger render={<Button size="lg" className="px-5" />}>
            <MessageSquare /> Enquire now
          </SheetTrigger>
          <SheetContent className="data-[side=right]:w-full data-[side=right]:sm:max-w-md">
            <SheetHeader>
              <SheetTitle>Enquire with {b.name}</SheetTitle>
              <SheetDescription>{b.agency ?? b.name.split(" ")[0]} will call you back or email you their contact details.</SheetDescription>
            </SheetHeader>
            <div className="px-4">
              <EnquiryForm brokerId={b.id} brokerName={b.name} />
            </div>
          </SheetContent>
        </Sheet>
      </div>

      <h2 className="mt-12 mb-4 text-2xl font-semibold tracking-tight">Listings breakdown</h2>
      <CategoryBreakdown counts={b.byCategory} />

      <h2 className="mt-12 mb-6 text-2xl font-semibold tracking-tight">Listings by {b.name.split(" ")[0]}</h2>
      {listings.length ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {listings.map((p) => (
            <PropertyCard key={p.id} p={p} />
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground">No live listings right now — enquire to ask about upcoming properties.</p>
      )}

      <h2 id="reviews" className="mt-12 mb-6 text-2xl font-semibold tracking-tight">Reviews</h2>
      <BrokerReviews brokerId={b.id} brokerName={b.name} reviews={b.reviews} />
    </div>
  )
}
