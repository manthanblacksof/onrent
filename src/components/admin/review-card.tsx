"use client"

import { useState, useTransition } from "react"
import Image from "next/image"
import Link from "next/link"
import { Check, ExternalLink, Mail, Phone, X } from "lucide-react"
import { toast } from "sonner"
import { StatusBadge } from "@/components/broker/status-badge"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { reviewListing } from "@/lib/actions"
import { categoryLabel, furnishingLabel, isMonthly, typeLabel, type Property } from "@/lib/catalog"
import { formatPrice } from "@/lib/utils"

export type AdminListing = Property & { owner: Property["owner"] & { email: string; phone: string }; updatedAt: string }

const fmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })

export function ReviewCard({ p }: { p: AdminListing }) {
  const [pending, start] = useTransition()
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState("")

  const act = (status: "ACTIVE" | "REJECTED") =>
    start(async () => {
      const r = await reviewListing(p.id, status, status === "REJECTED" ? reason.trim() : undefined)
      if (!r.ok) return void toast.error(r.error)
      setRejecting(false)
      toast.success(status === "ACTIVE" ? "Approved — listing is live" : "Listing rejected")
    })

  const specs = [
    p.bhk && `${p.bhk} BHK`,
    `${p.areaSqft.toLocaleString("en-IN")} sq.ft`,
    p.bathrooms && `${p.bathrooms} bath`,
    p.furnishing && furnishingLabel(p.furnishing),
    p.totalFloors && (p.floor != null ? `Floor ${p.floor}/${p.totalFloors}` : `${p.totalFloors} floors`),
    p.possession === "UNDER_CONSTRUCTION" ? "Under construction" : "Ready to move",
  ].filter(Boolean)

  return (
    <article className="surface overflow-hidden">
      <div className="flex gap-1 overflow-x-auto bg-muted p-1 [scrollbar-width:thin]">
        {p.images.map((img) => (
          <a key={img.path} href={img.url} target="_blank" rel="noreferrer" className="relative h-28 w-40 shrink-0 overflow-hidden rounded-md">
            <Image src={img.url} alt="" fill sizes="160px" className="object-cover" />
          </a>
        ))}
      </div>
      <div className="grid gap-5 p-5 lg:grid-cols-[1fr_260px]">
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={p.status} />
            <Badge variant="secondary">{categoryLabel(p.category)}</Badge>
            <Badge variant="secondary">{typeLabel(p.propertyType)}</Badge>
            <span className="text-xs text-muted-foreground" suppressHydrationWarning>
              Updated {fmt.format(new Date(p.updatedAt))}
            </span>
          </div>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold">{p.title}</h2>
            <p className="text-lg font-semibold">
              {formatPrice(p.price)}
              {isMonthly(p.category) && <span className="text-sm font-normal text-muted-foreground">/month</span>}
            </p>
          </div>
          <p className="text-sm text-muted-foreground">
            {p.address}, {p.locality}, {p.city} ·{" "}
            <a
              href={`https://www.openstreetmap.org/?mlat=${p.latitude}&mlon=${p.longitude}#map=16/${p.latitude}/${p.longitude}`}
              target="_blank"
              rel="noreferrer"
              className="text-primary hover:underline"
            >
              Check pin
            </a>
          </p>
          <p className="text-sm">{specs.join(" · ")}</p>
          <p className="line-clamp-4 text-sm whitespace-pre-line text-muted-foreground">{p.description}</p>
          {p.amenities.length > 0 && <p className="text-xs text-muted-foreground">Amenities: {p.amenities.join(", ")}</p>}
          {p.status === "REJECTED" && p.rejectionReason && <p className="rounded-lg tint-destructive p-3 text-sm">Rejected: {p.rejectionReason}</p>}
        </div>

        <aside className="space-y-4 lg:border-l lg:pl-5">
          <div className="space-y-1 text-sm">
            <p className="font-medium">{p.owner.name}</p>
            {p.owner.agency && <p className="text-muted-foreground">{p.owner.agency}</p>}
            <a href={`mailto:${p.owner.email}`} className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground">
              <Mail className="size-3.5" /> <span className="truncate">{p.owner.email}</span>
            </a>
            <a href={`tel:${p.owner.phone.replace(/[^\d+]/g, "")}`} className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground">
              <Phone className="size-3.5" /> {p.owner.phone}
            </a>
          </div>
          <div className="grid gap-2">
            {p.status !== "ACTIVE" && (
              <Button onClick={() => act("ACTIVE")} disabled={pending}>
                <Check /> Approve
              </Button>
            )}
            {p.status !== "REJECTED" && (
              <Button variant="outline" onClick={() => setRejecting(true)} disabled={pending}>
                <X /> Reject
              </Button>
            )}
            {p.status === "ACTIVE" && (
              <Link href={`/properties/${p.id}`} target="_blank" className={buttonVariants({ variant: "ghost" })}>
                View public page <ExternalLink />
              </Link>
            )}
          </div>
        </aside>
      </div>

      <AlertDialog open={rejecting} onOpenChange={setRejecting}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reject &ldquo;{p.title}&rdquo;?</AlertDialogTitle>
            <AlertDialogDescription>The broker sees this reason and can edit and resubmit.</AlertDialogDescription>
          </AlertDialogHeader>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            maxLength={500}
            placeholder="e.g. Photos don't match the address, or contact details are in the description"
            aria-label="Reason"
            autoFocus
          />
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button variant="destructive" onClick={() => act("REJECTED")} disabled={pending || !reason.trim()}>
              Reject listing
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </article>
  )
}
