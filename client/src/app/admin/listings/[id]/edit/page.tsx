import { Suspense } from "react"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { ListingForm } from "@/components/broker/listing-form"
import { StatusBadge } from "@/components/broker/status-badge"
import { FormSkeleton } from "@/components/skeletons"
import { ApiError } from "@/lib/api"
import type { Property } from "@/lib/catalog"
import { authed, getCities, requireAdmin } from "@/lib/server"

export default function AdminEditListingPage({ params }: PageProps<"/admin/listings/[id]/edit">) {
  return (
    <Suspense fallback={<FormSkeleton heading />}>
      <Edit params={params} />
    </Suspense>
  )
}

async function Edit({ params }: Pick<PageProps<"/admin/listings/[id]/edit">, "params">) {
  await requireAdmin()
  const { id } = await params
  const cities = getCities()
  // Not cached: the form must start from the listing as it is now.
  const listing = await authed<Property>(`/admin/listings/${encodeURIComponent(id)}`).catch((e) => {
    if (e instanceof ApiError && e.status === 404) notFound()
    throw e
  })

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/listings" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> All listings
        </Link>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">Edit listing</h1>
          <StatusBadge status={listing.status} />
        </div>
        <p className="text-muted-foreground">
          Listed by{" "}
          <Link href={`/brokers/${listing.owner.id}`} target="_blank" className="font-medium text-foreground hover:underline">
            {listing.owner.name}
          </Link>
          . Changes apply as soon as you save; the listing stays under their account.
        </p>
      </div>
      <ListingForm listing={listing} cities={await cities} asAdmin />
    </div>
  )
}
