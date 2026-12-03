import type { Metadata } from "next"
import { FavoritesGrid } from "@/components/favorites-grid"

export const metadata: Metadata = { title: "Favorites · OnRent" }

export default function FavoritesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Your favorites</h1>
      <p className="mt-1 text-muted-foreground">Saved on this device. No account needed.</p>
      <div className="mt-6">
        <FavoritesGrid />
      </div>
    </div>
  )
}
