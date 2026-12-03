import { Badge } from "@/components/ui/badge"
import type { ListingStatus } from "@/lib/catalog"
import { cn } from "@/lib/utils"

const STYLES: Record<ListingStatus, [string, string]> = {
  ACTIVE: ["Active", "tint-success"],
  PENDING: ["In review", "tint-warning"],
  INACTIVE: ["Inactive", "bg-muted text-muted-foreground"],
  REJECTED: ["Rejected", "tint-destructive"],
}

export function StatusBadge({ status }: { status: ListingStatus }) {
  const [label, style] = STYLES[status]
  return <Badge className={cn("border-0", style)}>{label}</Badge>
}
