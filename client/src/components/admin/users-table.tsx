"use client"

import { useTransition } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { setBlocked } from "@/lib/actions"

export type AdminUser = {
  id: string
  name: string
  email: string
  phone: string
  role: "BROKER" | "ADMIN"
  isBlocked: boolean
  createdAt: string
  _count: { listings: number; inquiries: number }
}

const fmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" })

export function UsersTable({ users, meId }: { users: AdminUser[]; meId: string }) {
  return (
    <div className="surface overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">User</TableHead>
            <TableHead className="hidden md:table-cell">Phone</TableHead>
            <TableHead className="hidden text-right md:table-cell">Listings</TableHead>
            <TableHead className="hidden text-right md:table-cell">Enquiries</TableHead>
            <TableHead className="hidden md:table-cell">Joined</TableHead>
            <TableHead className="pr-4">Blocked</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((u) => (
            <Row key={u.id} u={u} self={u.id === meId} />
          ))}
          {users.length === 0 && (
            <TableRow>
              <TableCell colSpan={6} className="py-12 text-center text-muted-foreground">
                No users found.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )
}

function Row({ u, self }: { u: AdminUser; self: boolean }) {
  const [pending, start] = useTransition()
  const toggle = (on: boolean) =>
    start(async () => {
      const r = await setBlocked(u.id, on)
      if (r.ok) toast.success(on ? `${u.name} is blocked` : `${u.name} is unblocked`)
      else toast.error(r.error)
    })

  return (
    <TableRow className={u.isBlocked ? "bg-destructive/5" : undefined}>
      <TableCell className="pl-4">
        <div className="flex items-center gap-2">
          <Link href={`/brokers/${u.id}`} target="_blank" className="font-medium hover:underline">
            {u.name}
          </Link>
          {u.role === "ADMIN" && <Badge variant="secondary">Admin</Badge>}
        </div>
        <p className="max-w-52 truncate text-xs text-muted-foreground sm:max-w-none">{u.email}</p>
        {/* phones: the hidden columns, condensed */}
        <p className="text-xs text-muted-foreground md:hidden">
          <a href={`tel:${u.phone.replace(/[^d+]/g, "")}`} className="hover:text-foreground">{u.phone}</a> · {u._count.listings} listings · {u._count.inquiries} enq.
        </p>
      </TableCell>
      <TableCell className="hidden text-sm md:table-cell">{u.phone}</TableCell>
      <TableCell className="hidden text-right tabular-nums md:table-cell">{u._count.listings}</TableCell>
      <TableCell className="hidden text-right tabular-nums md:table-cell">{u._count.inquiries}</TableCell>
      <TableCell className="hidden text-sm text-muted-foreground md:table-cell" suppressHydrationWarning>
        {fmt.format(new Date(u.createdAt))}
      </TableCell>
      <TableCell className="pr-4">
        <Switch checked={u.isBlocked} disabled={pending || u.role === "ADMIN" || self} onCheckedChange={toggle} aria-label={`Block ${u.name}`} />
      </TableCell>
    </TableRow>
  )
}
