import Link from "next/link"
import { ArrowRight, ArrowUp } from "lucide-react"
import { Logo } from "@/components/site-header"
import { CATEGORIES } from "@/lib/catalog"
import { getCities } from "@/lib/server"

/** Footer of every public and sign-in page. `dark` switches the theme tokens, so it stays dark on the light site. */
export async function SiteFooter() {
  const cities = await getCities().catch(() => []) // the footer must not take a page down with it

  return (
    <footer className="dark bg-card text-foreground">
      <div className="mx-auto max-w-7xl px-4 pt-14 pb-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            {/* white tile: the logo's black mark would vanish on the dark background */}
            <div className="w-fit rounded-lg bg-white p-3">
              <Logo />
            </div>
            <p className="mt-4 max-w-60 text-sm text-muted-foreground">Homes, offices, plots and PGs across India. Enquire for free, no login needed.</p>
          </div>

          <Column title="Properties" more={{ href: "/properties", label: "View all properties" }}>
            {CATEGORIES.map((c) => ({ href: `/properties?category=${c.value}`, label: c.label }))}
          </Column>

          {cities.length > 0 && (
            <Column title="Popular cities">{cities.slice(0, 5).map((c) => ({ href: `/properties?city=${encodeURIComponent(c.name)}`, label: c.name }))}</Column>
          )}

          <Column title="Brokers and owners" more={{ href: "/broker/signup", label: "Post a free listing" }}>
            {[
              { href: "/broker/login", label: "Broker login" },
              { href: "/favorites", label: "Your favorites" },
            ]}
          </Column>
        </div>

        <div className="relative mt-12 flex items-center justify-center border-t px-12 pt-8">
          <p className="text-center text-sm text-muted-foreground">© 2026 OnRent. All rights reserved.</p>
          <a
            href="#"
            aria-label="Back to top"
            className="absolute right-0 grid size-10 place-items-center rounded-full bg-primary text-primary-foreground transition hover:bg-primary/80"
          >
            <ArrowUp className="size-5" />
          </a>
        </div>
      </div>
    </footer>
  )
}

type Item = { href: string; label: string }

function Column({ title, children, more }: { title: string; children: Item[]; more?: Item }) {
  return (
    <nav aria-label={title}>
      <h2 className="text-lg font-semibold after:mt-2 after:block after:h-0.5 after:w-11 after:bg-primary">{title}</h2>
      <ul className="mt-4 text-sm">
        {children.map(({ href, label }) => (
          <li key={href}>
            <Link href={href} className="inline-block py-1.5 text-muted-foreground transition hover:text-foreground">
              {label}
            </Link>
          </li>
        ))}
        {more && (
          <li>
            <Link href={more.href} className="inline-flex items-center gap-1.5 py-1.5 font-medium text-primary hover:underline">
              {more.label} <ArrowRight className="size-4" />
            </Link>
          </li>
        )}
      </ul>
    </nav>
  )
}
