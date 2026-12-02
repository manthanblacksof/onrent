import { notFound } from "next/navigation"
import { ApiError } from "@/lib/api"
import { ListingForm } from "@/components/broker/listing-form"
import { StatusBadge } from "@/components/broker/status-badge"
import type { Property } from "@/lib/catalog"
import { authed, getCities } from "@/lib/server"

// Suspense comes from the sibling loading.tsx
export default async function EditListingPage({ params }: PageProps<"/broker/listings/[id]/edit">) {
  const { id } = await params
  const cities = getCities()
  const listing = await authed<Property>(`/broker/listings/${encodeURIComponent(id)}`).catch((e) => {
    if (e instanceof ApiError && e.status === 404) notFound()
    throw e
  })

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">Edit listing</h1>
          <StatusBadge status={listing.status} />
        </div>
        <p className="text-muted-foreground">Saving sends the listing back for a quick review.</p>
        {listing.status === "REJECTED" && listing.rejectionReason && (
          <p className="mt-3 rounded-lg tint-destructive p-3 text-sm">Rejected: {listing.rejectionReason}</p>
        )}
      </div>
      <ListingForm listing={listing} cities={await cities} />
    </div>
  )
}
