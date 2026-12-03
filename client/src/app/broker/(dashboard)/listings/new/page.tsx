import { ListingForm } from "@/components/broker/listing-form"
import { getCities } from "@/lib/server"

export default async function NewListingPage() {
  const cities = await getCities()
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Add a listing</h1>
        <p className="text-muted-foreground">Your listing goes live as soon as you publish it.</p>
      </div>
      <ListingForm cities={cities} />
    </div>
  )
}
