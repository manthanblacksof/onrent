import { Suspense } from "react"
import Form from "next/form"
import { Search } from "lucide-react"
import { UsersTable, type AdminUser } from "@/components/admin/users-table"
import { Pager } from "@/components/pager"
import { Input } from "@/components/ui/input"
import type { Paged } from "@/lib/catalog"
import { authed, requireAdmin } from "@/lib/server"

export default function UsersPage({ searchParams }: PageProps<"/admin/users">) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
        <p className="text-muted-foreground">Blocking signs a broker out and hides all their listings from the site.</p>
      </div>
      <Suspense fallback={<div className="surface h-64 animate-pulse" />}>
        <Users searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

async function Users({ searchParams }: Pick<PageProps<"/admin/users">, "searchParams">) {
  const me = await requireAdmin()
  const sp = await searchParams
  const q = typeof sp.q === "string" ? sp.q.trim() : ""
  const page = Math.max(1, Number(sp.page) || 1)
  const data = await authed<Paged<AdminUser>>(`/admin/users?${new URLSearchParams({ ...(q && { q }), page: String(page), pageSize: "20" })}`)
  const href = (n: number) => `/admin/users?${new URLSearchParams({ ...(q && { q }), ...(n > 1 && { page: String(n) }) })}`

  return (
    <div className="space-y-4">
      <Form action="/admin/users" className="relative max-w-sm">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input name="q" defaultValue={q} placeholder="Search name or email" className="pl-9" aria-label="Search users" />
      </Form>
      <UsersTable users={data.items} meId={me.id} />
      <Pager page={data.page} pages={data.pages} href={href} />
    </div>
  )
}
