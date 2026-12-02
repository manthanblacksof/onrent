import type { Metadata } from "next"
import { ShortlistGrid } from "@/components/shortlist-grid"

export const metadata: Metadata = { title: "Shortlist · OnRent" }

export default function ShortlistPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Your shortlist</h1>
      <p className="mt-1 text-muted-foreground">Saved on this device. No account needed.</p>
      <div className="mt-6">
        <ShortlistGrid />
      </div>
    </div>
  )
}
