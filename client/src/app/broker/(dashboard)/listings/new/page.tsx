import { Suspense } from "react"
import { ListingForm } from "@/components/broker/listing-form"
import { VerifyFirstDialog } from "@/components/broker/verify-email"
import { FormSkeleton } from "@/components/skeletons"
import { getCities, getMe } from "@/lib/server"

export default function NewListingPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Add a listing</h1>
        <p className="text-muted-foreground">Your listing goes live as soon as you publish it.</p>
      </div>
      <Suspense fallback={<FormSkeleton />}>
        <Form />
      </Suspense>
    </div>
  )
}

// Unverified brokers get the "verify first" popup instead of the form (the API refuses their listings too).
async function Form() {
  const [me, cities] = await Promise.all([getMe(), getCities()])
  if (!me?.emailVerified) return <VerifyFirstDialog />
  return <ListingForm cities={cities} />
}
