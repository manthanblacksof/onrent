import Image from "next/image"
import Link from "next/link"
import { ArrowRight, BadgeCheck, MapPin, PhoneCall, Star, Zap } from "lucide-react"
import { CurrentLocation } from "@/components/current-location"
import { HeroSearch } from "@/components/hero-search"
import { LogoMarquee } from "@/components/logo-marquee"
import { NearbyBuys } from "@/components/nearby-buys"
import { PropertyCard } from "@/components/property-card"
import { PropertyCarousel } from "@/components/property-carousel"
import { buttonVariants } from "@/components/ui/button"
import { cityImage, img, initials } from "@/lib/catalog"
import { getHome } from "@/lib/server"

export default async function HomePage() {
  // ponytail: "recommended" = newest buyable listings (API /home); swap for a featured flag / ranking later
  const { recommended, fresh: featured, topBuys, cities, brokers } = await getHome()

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden">
        <Image
          src={img("1600596542815-ffad4c1539a9", 1920)}
          alt=""
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-scrim/60 via-scrim/40 to-scrim/60" />
        <div className="mx-auto flex max-w-7xl flex-col items-center px-4 py-24 text-center sm:py-32">
          <p className="mb-5 flex items-center gap-1.5 rounded-full bg-scrim/40 px-3 py-1 text-sm text-on-scrim backdrop-blur">
            <MapPin className="size-4" /> Showing properties <CurrentLocation />
          </p>
          <h1 className="max-w-3xl text-3xl font-semibold tracking-tight text-on-scrim sm:text-4xl lg:text-5xl">
            Find a place you&apos;ll love to call home
          </h1>
          <p className="mt-3 max-w-xl text-base text-on-scrim/80 sm:mt-4 sm:text-lg">
            Thousands of verified homes, offices, plots and PGs. Call owners directly — no sign-up required.
          </p>
          <div className="mt-10 flex w-full justify-center">
            <HeroSearch cities={cities} />
          </div>
        </div>
      </section>

      {/* Top properties to buy in your area */}
      {topBuys.length > 0 && <section className="mx-auto max-w-7xl px-4 pt-14">
        <NearbyBuys fallback={topBuys} />
      </section>}

      {/* Recommended */}
      {recommended.length > 0 && <section className="mx-auto max-w-7xl px-4 py-14">
        <SectionHeading title="Recommended projects" subtitle="Homes, new projects, plots and offices to buy" href="/properties?category=SALE" />
        <PropertyCarousel items={recommended} />
      </section>}

      {/* Featured */}
      {featured.length > 0 && <section className="mx-auto max-w-7xl px-4 pb-16">
        <SectionHeading title="Fresh listings" subtitle="Hand-picked properties added this week" href="/properties" />
        <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
          {featured.map((p) => (
            <PropertyCard key={p.id} p={p} />
          ))}
        </div>
      </section>}

      {/* Cities */}
      {cities.length > 0 && <section className="bg-muted/40 py-16">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeading title="Explore by city" subtitle="Popular markets across India" />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-6">
            {cities.slice(0, 6).map((c) => (
              <Link
                key={c.name}
                href={`/properties?city=${encodeURIComponent(c.name)}`}
                className="group relative aspect-[3/4] overflow-hidden rounded-xl"
              >
                <Image
                  src={img(cityImage(c.name), 400)}
                  alt={c.name}
                  fill
                  sizes="(min-width: 1024px) 16vw, 50vw"
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-scrim/70 to-transparent" />
                <div className="absolute bottom-0 p-4 text-on-scrim">
                  <p className="font-semibold">{c.name}</p>
                  <p className="text-sm text-on-scrim/80">{c.count.toLocaleString("en-IN")} listings</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>}

      {/* Top brokers */}
      {brokers.length > 0 && <section className="mx-auto max-w-7xl px-4 pt-16">
        <SectionHeading title="Top brokers" subtitle="Trusted experts with the most listings" />
        <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
          {brokers.map((b) => (
            <div key={b.id} className="surface flex flex-col items-center p-3 text-center sm:p-6">
              <div className="relative grid size-20 place-items-center overflow-hidden rounded-full bg-primary/10 text-xl font-semibold text-primary">
                {b.avatarUrl ? <Image src={b.avatarUrl} alt={b.name} fill sizes="80px" className="object-cover" /> : initials(b.name)}
              </div>
              <h3 className="mt-4 flex items-center gap-1 font-medium">
                <Link href={`/brokers/${b.id}`} className="hover:underline">
                  {b.name}
                </Link>
                {b.emailVerified && <BadgeCheck className="size-4 fill-blue-500 text-white" aria-label="Verified" />}
              </h3>
              <p className="mb-4 flex-1 text-xs text-muted-foreground sm:text-sm">{[b.agency, b.city].filter(Boolean).join(" · ") || "Broker"}</p>
              <dl className="grid w-full grid-cols-3 border-t pt-4 text-xs sm:text-sm">
                {[
                  { label: "Rating", value: b.rating ? <span className="inline-flex items-center gap-0.5">{b.rating.toFixed(1)} <Star className="size-3.5 fill-amber-400 text-amber-400" /></span> : "New" },
                  { label: "Listings", value: b.listings },
                  { label: "Years", value: b.experienceYears },
                ].map(({ label, value }) => (
                  <div key={label} className="flex flex-col-reverse">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4 grid w-full gap-2 sm:mt-5">
                <Link href={`/brokers/${b.id}`} className={buttonVariants({ variant: "outline" })}>
                  View profile <ArrowRight />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>}

      {/* Why */}
      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-16 md:grid-cols-3">
        {[
          { icon: PhoneCall, title: "Private enquiries", text: "Enquire without signing up. Owners and brokers call you back. Their numbers stay private, and so does yours." },
          { icon: Star, title: "Rated brokers", text: "Star reviews from real customers on every broker profile." },
          { icon: Zap, title: "List in minutes", text: "Brokers and owners can publish with photos in under 5 minutes." },
        ].map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex gap-4">
            <Icon className="size-6 shrink-0 text-primary" />
            <div>
              <h3 className="font-medium">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Broker CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20">
        <div className="flex flex-col items-start justify-between gap-6 rounded-xl bg-primary p-8 shadow-card text-primary-foreground sm:flex-row sm:items-center sm:p-12">
          <div>
            <h2 className="text-2xl font-semibold">Own a property or a brokerage?</h2>
            <p className="mt-2 text-primary-foreground/80">List for free and get enquiries straight to your dashboard.</p>
          </div>
          <Link href="/broker/signup" className={buttonVariants({ variant: "secondary", size: "lg", className: "px-5" })}>
            Post a free listing <ArrowRight />
          </Link>
        </div>
      </section>

      {/* Partners */}
      {/* same width as the Broker CTA above */}
      <section className="mx-auto max-w-7xl px-4 pb-20">
        <SectionHeading title="Trusted by leading developers" subtitle="Builders and agencies listing with OnRent" />
        <LogoMarquee />
      </section>
    </>
  )
}

function SectionHeading({ title, subtitle, href }: { title: string; subtitle: string; href?: string }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        <p className="text-muted-foreground">{subtitle}</p>
      </div>
      {href && (
        <Link href={href} className="flex shrink-0 items-center gap-1 text-sm font-medium text-primary hover:underline">
          View all <ArrowRight className="size-4" />
        </Link>
      )}
    </div>
  )
}
