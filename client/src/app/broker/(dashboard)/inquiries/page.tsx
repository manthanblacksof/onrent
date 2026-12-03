import { Suspense } from "react"
import { InquiryList } from "@/components/broker/inquiries"
import type { Inquiry, Paged } from "@/lib/catalog"
import { authedCached } from "@/lib/server"

const PAGE_SIZE = 5

export default function InquiriesPage({ searchParams }: PageProps<"/broker/inquiries">) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Enquiries</h1>
        <p className="text-muted-foreground">Buyers and tenants who enquired. Call them directly or email them your details. Your number is never shown publicly.</p>
      </div>
      <Suspense fallback={<div className="surface h-48 animate-pulse" />}>
        <List searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

async function List({ searchParams }: Pick<PageProps<"/broker/inquiries">, "searchParams">) {
  const page = Math.max(1, Number((await searchParams).page) || 1)
  const data = await authedCached<Paged<Inquiry>>(`/broker/inquiries?page=${page}&pageSize=${PAGE_SIZE}`)
  return <InquiryList data={data} pageSize={PAGE_SIZE} />
}
