import { Suspense } from "react"
import Link from "next/link"
import { Plus } from "lucide-react"
import { ListingsTable } from "@/components/broker/listings-table"
import { buttonVariants } from "@/components/ui/button"
import type { Property } from "@/lib/catalog"
import { authed } from "@/lib/server"

export default function ListingsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My listings</h1>
          <p className="text-muted-foreground">Edit, pause or remove your properties.</p>
        </div>
        <Link href="/broker/listings/new" className={buttonVariants({ size: "lg", className: "px-4" })}>
          <Plus /> Add listing
        </Link>
      </div>
      <Suspense fallback={<div className="surface h-64 animate-pulse" />}>
        <Rows />
      </Suspense>
    </div>
  )
}

async function Rows() {
  return <ListingsTable initial={await authed<Property[]>("/broker/listings")} />
}
