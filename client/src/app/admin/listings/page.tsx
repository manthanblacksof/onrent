import Form from "next/form"
import Image from "next/image"
import Link from "next/link"
import { ExternalLink, Pencil, Search } from "lucide-react"
import { StatusBadge } from "@/components/broker/status-badge"
import { Pager } from "@/components/pager"
import { ParamsSuspense, TableSkeleton } from "@/components/skeletons"
import { buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { accountLabel, categoryLabel, type Paged, type Property } from "@/lib/catalog"
import { authedCached, requireAdmin } from "@/lib/server"
import { formatPrice } from "@/lib/utils"

export default function AdminListingsPage({ searchParams }: PageProps<"/admin/listings">) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Listings</h1>
        <p className="text-muted-foreground">Every listing on OnRent, newest first. Edit any of them on the poster&apos;s behalf.</p>
      </div>
      <ParamsSuspense searchParams={searchParams} fallback={<TableSkeleton rows={10} photo />}>
        <Listings searchParams={searchParams} />
      </ParamsSuspense>
    </div>
  )
}

async function Listings({ searchParams }: Pick<PageProps<"/admin/listings">, "searchParams">) {
  await requireAdmin()
  const sp = await searchParams
  const q = typeof sp.q === "string" ? sp.q.trim() : ""
  const page = Math.max(1, Number(sp.page) || 1)
  const data = await authedCached<Paged<Property>>(`/admin/listings?${new URLSearchParams({ ...(q && { q }), page: String(page), pageSize: "15" })}`)
  const href = (n: number) => `/admin/listings?${new URLSearchParams({ ...(q && { q }), ...(n > 1 && { page: String(n) }) })}`

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Form action="/admin/listings" className="relative w-full max-w-xs">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={q} placeholder="Search title, locality or city" className="pl-9" aria-label="Search listings" />
        </Form>
        <p className="text-sm text-muted-foreground">{data.total.toLocaleString("en-IN")} listings</p>
      </div>
      <div className="surface overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-4">Property</TableHead>
              <TableHead className="hidden xl:table-cell">Posted by</TableHead>
              <TableHead className="hidden xl:table-cell">Type</TableHead>
              <TableHead className="hidden xl:table-cell">Price</TableHead>
              <TableHead className="hidden xl:table-cell">Status</TableHead>
              <TableHead className="hidden text-right xl:table-cell">Enquiries</TableHead>
              <TableHead className="pr-4" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="pl-4">
                  <div className="flex items-center gap-3">
                    <Image src={p.images[0]?.url ?? ""} alt="" width={56} height={42} className="h-[42px] w-14 rounded-md object-cover" />
                    <div className="min-w-0">
                      <p className="max-w-40 truncate font-medium sm:max-w-64">{p.title}</p>
                      <p className="max-w-40 truncate text-xs text-muted-foreground sm:max-w-64">
                        {p.locality}, {p.city} · {p.images.length} photos
                      </p>
                      {/* phones: the hidden columns, condensed */}
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground xl:hidden">
                        <span className="font-medium text-foreground">{formatPrice(p.price)}</span> {categoryLabel(p.category)} · {p.owner.name} ({accountLabel(p.owner.accountType)})
                        <StatusBadge status={p.status} />
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="hidden text-sm xl:table-cell">
                  <Link href={`/brokers/${p.owner.id}`} target="_blank" className="hover:underline">
                    {p.owner.name}
                  </Link>
                  <p className="text-xs text-muted-foreground">{accountLabel(p.owner.accountType)}</p>
                </TableCell>
                <TableCell className="hidden text-sm xl:table-cell">{categoryLabel(p.category)}</TableCell>
                <TableCell className="hidden font-medium xl:table-cell">{formatPrice(p.price)}</TableCell>
                <TableCell className="hidden xl:table-cell">
                  <StatusBadge status={p.status} />
                </TableCell>
                <TableCell className="hidden text-right tabular-nums xl:table-cell">{p.inquiryCount}</TableCell>
                <TableCell className="pr-4">
                  <div className="flex justify-end gap-1">
                    <Link href={`/admin/listings/${p.id}/edit`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                      <Pencil /> <span className="hidden sm:inline">Edit</span>
                    </Link>
                    {p.status === "ACTIVE" && (
                      <Link href={`/properties/${p.id}`} target="_blank" aria-label="View public page" className={buttonVariants({ variant: "ghost", size: "icon-sm" })}>
                        <ExternalLink />
                      </Link>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {data.items.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="py-12 text-center text-muted-foreground">
                  No listings found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <Pager page={data.page} pages={data.pages} href={href} />
    </div>
  )
}
