import { Anchor, Building2, Castle, Compass, Flower2, Gem, Hexagon, House, Landmark, Leaf, Mountain, Sunrise, TrainFront, Trees, Warehouse, Waves } from "lucide-react"

// Placeholder partners: made-up names, an icon on a brand colour as the logo mark. Swap for real logos (next/image) later.
const LOGOS = [
  { name: "Skyline Developers", icon: Building2, color: "bg-sky-600" },
  { name: "Greenleaf Homes", icon: Leaf, color: "bg-emerald-600" },
  { name: "UrbanNest", icon: House, color: "bg-orange-500" },
  { name: "Archway Infra", icon: Landmark, color: "bg-slate-700" },
  { name: "BlueRock Realty", icon: Mountain, color: "bg-blue-700" },
  { name: "Horizon Estates", icon: Sunrise, color: "bg-amber-500" },
  { name: "MetroSpaces", icon: TrainFront, color: "bg-rose-600" },
  { name: "Crestview Group", icon: Castle, color: "bg-violet-600" },
  { name: "Lotus Buildcon", icon: Flower2, color: "bg-pink-500" },
  { name: "Harbor Living", icon: Anchor, color: "bg-cyan-700" },
  { name: "Aurum Properties", icon: Gem, color: "bg-yellow-600" },
  { name: "Evergreen Villas", icon: Trees, color: "bg-green-700" },
  { name: "Depot Logistics Parks", icon: Warehouse, color: "bg-stone-600" },
  { name: "Northpoint Realty", icon: Compass, color: "bg-indigo-600" },
  { name: "Hexa Constructions", icon: Hexagon, color: "bg-red-600" },
  { name: "Seaside Residences", icon: Waves, color: "bg-teal-600" },
]

/** Two rows of logo cards drifting in opposite directions, faded at both edges. CSS only; pauses on hover. */
export function LogoMarquee() {
  const half = Math.ceil(LOGOS.length / 2)
  return (
    <div className="space-y-4 [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
      <Row logos={LOGOS.slice(0, half)} />
      <Row logos={LOGOS.slice(half)} reverse />
    </div>
  )
}

function Row({ logos, reverse }: { logos: typeof LOGOS; reverse?: boolean }) {
  return (
    // py: room for the card shadows, which overflow-hidden would otherwise clip
    <div className="group flex overflow-hidden py-2">
      {/* The list twice, moved by half its width, so the loop has no seam. The copy is hidden from screen readers. */}
      <div className={`flex w-max animate-marquee group-hover:[animation-play-state:paused] motion-reduce:animate-none ${reverse ? "[animation-direction:reverse]" : ""}`}>
        {[...logos, ...logos].map(({ name, icon: Icon, color }, i) => (
          <div key={i} aria-hidden={i >= logos.length || undefined} className="px-2">
            <div className="flex items-center gap-3 rounded-md bg-card py-3 pr-5 pl-3 shadow-[0_2px_10px_-2px_oklch(0_0_0/0.12)]">
              <span className={`grid size-9 place-items-center rounded-lg text-white ${color}`}>
                <Icon className="size-5" />
              </span>
              <span className="font-semibold tracking-tight whitespace-nowrap">{name}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
