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
import { deleteListing, setListingStatus } from "@/lib/actions"
import { categoryLabel, type Property } from "@/lib/catalog"
import { formatPrice } from "@/lib/utils"

export function ListingsTable({ initial }: { initial: Property[] }) {
  const [rows, setRows] = useState(initial)
  const [deleting, setDeleting] = useState<Property>()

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
      <div className="surface overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-4">Property</TableHead>
              <TableHead className="hidden lg:table-cell">Type</TableHead>
              <TableHead className="hidden lg:table-cell">Price</TableHead>
              <TableHead className="hidden lg:table-cell">Status</TableHead>
              <TableHead className="hidden text-right lg:table-cell">Enquiries</TableHead>
              <TableHead className="lg:pl-6">Live</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((p) => (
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
                      <p className="max-w-36 truncate font-medium sm:max-w-64">{p.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {p.locality}, {p.city}
                      </p>
                      {/* phones: the hidden columns, condensed */}
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground lg:hidden">
                        <span className="font-medium text-foreground">{formatPrice(p.price)}</span> {categoryLabel(p.category)} · {p.inquiryCount} enq.
                        <StatusBadge status={p.status} />
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="hidden text-sm lg:table-cell">{categoryLabel(p.category)}</TableCell>
                <TableCell className="hidden font-medium lg:table-cell">{formatPrice(p.price)}</TableCell>
                <TableCell className="hidden lg:table-cell">
                  <StatusBadge status={p.status} />
                </TableCell>
                <TableCell className="hidden text-right tabular-nums lg:table-cell">{p.inquiryCount}</TableCell>
                <TableCell className="lg:pl-6">
                  <Switch
                    checked={p.status === "ACTIVE"}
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
            {rows.length === 0 && (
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
