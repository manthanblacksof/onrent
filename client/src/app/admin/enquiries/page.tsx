import Link from "next/link"
import { Mail, Phone } from "lucide-react"
import { Pager } from "@/components/pager"
import { ParamsSuspense, TableSkeleton } from "@/components/skeletons"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { accountLabel, type AccountType, type Inquiry, type Paged } from "@/lib/catalog"
import { authedCached, requireAdmin } from "@/lib/server"

type AdminInquiry = Inquiry & { broker: { id: string; name: string; accountType: AccountType } }

const fmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })

export default function AdminEnquiriesPage({ searchParams }: PageProps<"/admin/enquiries">) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Customer enquiries</h1>
        <p className="text-muted-foreground">Every enquiry sent to any owner or broker, with the customer&apos;s contact details.</p>
      </div>
      <ParamsSuspense searchParams={searchParams} fallback={<TableSkeleton />}>
        <Enquiries searchParams={searchParams} />
      </ParamsSuspense>
    </div>
  )
}

async function Enquiries({ searchParams }: Pick<PageProps<"/admin/enquiries">, "searchParams">) {
  await requireAdmin()
  const sp = await searchParams
  const data = await authedCached<Paged<AdminInquiry>>(`/admin/inquiries?page=${Math.max(1, Number(sp.page) || 1)}&pageSize=15`)
  return (
    <section className="space-y-4">
      <p className="text-sm text-muted-foreground">{data.total.toLocaleString("en-IN")} in total, newest first.</p>
      <div className="surface overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-4">Customer</TableHead>
              <TableHead className="hidden lg:table-cell">Enquired about</TableHead>
              <TableHead className="hidden lg:table-cell">Message</TableHead>
              <TableHead className="hidden pr-4 lg:table-cell">Received</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((i) => (
              <TableRow key={i.id}>
                <TableCell className="pl-4 align-top">
                  <p className="font-medium">{i.name}</p>
                  <a href={`tel:${i.phone.replace(/[^\d+]/g, "")}`} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                    <Phone className="size-3" /> {i.phone}
                  </a>
                  <a href={`mailto:${i.email}`} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                    <Mail className="size-3" /> {i.email}
                  </a>
                  {/* phones: the hidden columns, condensed */}
                  <div className="mt-2 space-y-0.5 text-xs whitespace-normal text-muted-foreground lg:hidden">
                    <p>
                      <span className="text-foreground">{i.property ? i.property.title : "Profile"}</span> · {i.broker.name} ({accountLabel(i.broker.accountType)})
                    </p>
                    {i.message && <p className="line-clamp-2">&ldquo;{i.message}&rdquo;</p>}
                    <p suppressHydrationWarning>{fmt.format(new Date(i.createdAt))}</p>
                  </div>
                </TableCell>
                <TableCell className="hidden max-w-64 align-top lg:table-cell">
                  <p className="truncate text-sm">
                    {i.property ? <Link href={`/properties/${i.property.id}`} target="_blank" className="hover:underline">{i.property.title}</Link> : "Profile"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    To: <Link href={`/brokers/${i.broker.id}`} target="_blank" className="hover:underline">{i.broker.name}</Link> · {accountLabel(i.broker.accountType)}
                  </p>
                </TableCell>
                <TableCell className="hidden max-w-80 align-top lg:table-cell">
                  <p className="line-clamp-2 text-sm whitespace-normal text-muted-foreground">{i.message || "—"}</p>
                </TableCell>
                <TableCell className="hidden pr-4 align-top text-sm text-muted-foreground lg:table-cell" suppressHydrationWarning>
                  {fmt.format(new Date(i.createdAt))}
                </TableCell>
              </TableRow>
            ))}
            {data.items.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="py-12 text-center text-muted-foreground">
                  No enquiries yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <Pager page={data.page} pages={data.pages} href={(n) => `/admin/enquiries${n > 1 ? `?page=${n}` : ""}`} />
    </section>
  )
}
