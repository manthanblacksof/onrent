import { Suspense } from "react"
import { DashboardShell } from "@/components/dashboard-shell"
import { ShellSkeleton } from "@/components/skeletons"
import { requireAdmin } from "@/lib/server"

// The role check wraps the whole shell, so non-admins never see the admin sidebar or links: signed out → login,
// signed-in broker → 404. Pages repeat requireAdmin() (deduped per request) and the API enforces the role on every call.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <AdminOnly>{children}</AdminOnly>
    </Suspense>
  )
}

async function AdminOnly({ children }: { children: React.ReactNode }) {
  await requireAdmin()
  return <DashboardShell area="admin">{children}</DashboardShell>
}
