import { ListingForm } from "@/components/broker/listing-form"
import { getCities } from "@/lib/server"

export default async function NewListingPage() {
  const cities = await getCities()
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Add a listing</h1>
        <p className="text-muted-foreground">New listings go live after a quick review.</p>
      </div>
      <ListingForm cities={cities} />
    </div>
  )
}
