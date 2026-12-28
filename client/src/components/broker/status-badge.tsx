import { Badge } from "@/components/ui/badge"
import type { ListingStatus } from "@/lib/catalog"
import { cn } from "@/lib/utils"

const STYLES: Record<ListingStatus, [string, string]> = {
  ACTIVE: ["Active", "bg-success/10 text-success"],
  PENDING: ["In review", "bg-warning/10 text-warning"],
  INACTIVE: ["Inactive", "bg-muted text-muted-foreground"],
  REJECTED: ["Rejected", "bg-destructive/10 text-destructive"],
}

export function StatusBadge({ status }: { status: ListingStatus }) {
  const [label, style] = STYLES[status]
  return <Badge className={cn("border-0", style)}>{label}</Badge>
}
