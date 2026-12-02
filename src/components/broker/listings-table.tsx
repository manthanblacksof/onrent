"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { ExternalLink, MoreHorizontal, Pencil, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { StatusBadge } from "@/components/broker/status-badge"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { deleteListing, setListingStatus } from "@/lib/actions"
import type { ListingStatus, Property } from "@/lib/catalog"
import { formatPrice } from "@/lib/utils"

const FILTERS: { label: string; value?: ListingStatus }[] = [
  { label: "All" },
  { label: "Active", value: "ACTIVE" },
  { label: "In review", value: "PENDING" },
  { label: "Inactive", value: "INACTIVE" },
]

export function ListingsTable({ initial }: { initial: Property[] }) {
  const [rows, setRows] = useState(initial)
  const [filter, setFilter] = useState<ListingStatus>()
  const [deleting, setDeleting] = useState<Property>()
  const shown = filter ? rows.filter((r) => r.status === filter) : rows

  // Optimistic: update the row now, put it back if the API refuses.
  async function toggle(p: Property, on: boolean) {
    const status = on ? "ACTIVE" : "INACTIVE"
    setRows((rs) => rs.map((r) => (r.id === p.id ? { ...r, status } : r)))
    const r = await setListingStatus(p.id, status)
    if (r.ok) toast.success(on ? "Listing is live" : "Listing hidden from search")
    else {
      setRows((rs) => rs.map((x) => (x.id === p.id ? { ...x, status: p.status } : x)))
      toast.error(r.error)
    }
  }

  async function remove(p: Property) {
    setDeleting(undefined)
    const r = await deleteListing(p.id)
    if (!r.ok) return toast.error(r.error)
    setRows((rs) => rs.filter((x) => x.id !== p.id))
    toast.success("Listing deleted")
  }

  return (
    <>
      <Tabs value={filter ?? "ALL"} onValueChange={(v) => setFilter(v === "ALL" ? undefined : (v as ListingStatus))} className="overflow-x-auto">
        <TabsList>
          {FILTERS.map((f) => (
            <TabsTrigger key={f.label} value={f.value ?? "ALL"} className="px-3">
              {f.label}
              <span className="text-muted-foreground">
                {f.value ? rows.filter((r) => r.status === f.value).length : rows.length}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="surface overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-4">Property</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Views</TableHead>
              <TableHead className="text-right">Enquiries</TableHead>
              <TableHead>Live</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="pl-4">
                  <div className="flex items-center gap-3">
                    <Image
                      src={p.images[0]?.url ?? ""}
                      alt=""
                      width={56}
                      height={42}
                      className="h-[42px] w-14 rounded-md object-cover"
                    />
                    <div className="min-w-0">
                      <p className="max-w-64 truncate font-medium">{p.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {p.locality}, {p.city}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="font-medium">{formatPrice(p.price)}</TableCell>
                <TableCell>
                  <StatusBadge status={p.status} />
                </TableCell>
                <TableCell className="text-right tabular-nums">{p.viewCount.toLocaleString("en-IN")}</TableCell>
                <TableCell className="text-right tabular-nums">{p.inquiryCount}</TableCell>
                <TableCell
                  title={
                    p.status === "PENDING"
                      ? "Being checked by our team — you can go live once it's approved"
                      : p.status === "REJECTED"
                        ? "Rejected — edit and resubmit to go live"
                        : undefined
                  }
                >
                  <Switch
                    checked={p.status === "ACTIVE"}
                    disabled={p.status === "PENDING" || p.status === "REJECTED"}
                    onCheckedChange={(on) => toggle(p, on)}
                    aria-label="Toggle listing visibility"
                  />
                </TableCell>
                <TableCell className="pr-4 text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label="Actions" />}>
                      <MoreHorizontal />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem render={<Link href={`/broker/listings/${p.id}/edit`} />}>
                        <Pencil /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem render={<Link href={`/properties/${p.id}`} target="_blank" />}>
                        <ExternalLink /> View public page
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem variant="destructive" onClick={() => setDeleting(p)}>
                        <Trash2 /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
            {shown.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="py-12 text-center text-muted-foreground">
                  No listings here yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this listing?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{deleting?.title}&rdquo; and its photos will be permanently removed. This can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => deleting && remove(deleting)}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
