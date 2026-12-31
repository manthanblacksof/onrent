"use client"

import { useOptimistic, useTransition } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { updateUser } from "@/lib/actions"
import { userLabel, type AccountType } from "@/lib/catalog"

export type AdminUser = {
  id: string
  name: string
  email: string
  phone: string
  role: "BROKER" | "ADMIN"
  accountType: AccountType
  isBlocked: boolean
  emailVerified: boolean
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
            <TableHead className="hidden lg:table-cell">Phone</TableHead>
            <TableHead className="hidden text-right lg:table-cell">Listings</TableHead>
            <TableHead className="hidden text-right lg:table-cell">Enquiries</TableHead>
            <TableHead className="hidden pl-6 lg:table-cell">Joined</TableHead>
            <TableHead>Verified</TableHead>
            <TableHead className="pr-4">Blocked</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((u) => (
            <Row key={u.id} u={u} self={u.id === meId} />
          ))}
          {users.length === 0 && (
            <TableRow>
              <TableCell colSpan={7} className="py-12 text-center text-muted-foreground">
                No users found.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )
}

function Row({ u: saved, self }: { u: AdminUser; self: boolean }) {
  // switches flip at once and fall back if the save fails
  const [u, change] = useOptimistic(saved, (user, c: Partial<AdminUser>) => ({ ...user, ...c }))
  const [pending, start] = useTransition()
  const locked = pending || u.role === "ADMIN" || self
  const save = (c: Parameters<typeof updateUser>[1], done: string) =>
    start(async () => {
      change(c)
      const r = await updateUser(u.id, c)
      if (r.ok) toast.success(`${u.name} is ${done}`)
      else toast.error(r.error)
    })

  return (
    <TableRow className={u.isBlocked ? "bg-destructive/5" : undefined}>
      <TableCell className="pl-4">
        <div className="flex items-center gap-2">
          <Link href={`/brokers/${u.id}`} target="_blank" className="font-medium hover:underline">
            {u.name}
          </Link>
          <Badge variant="secondary">{userLabel(u)}</Badge>
        </div>
        <p className="max-w-40 truncate text-xs text-muted-foreground sm:max-w-none">{u.email}</p>
        {/* phones: the hidden columns, condensed */}
        <p className="max-w-40 text-xs whitespace-normal text-muted-foreground sm:max-w-none lg:hidden">
          <a href={`tel:${u.phone.replace(/[^\d+]/g, "")}`} className="hover:text-foreground">{u.phone}</a> · {u._count.listings} listings · {u._count.inquiries} enq.
        </p>
      </TableCell>
      <TableCell className="hidden text-sm lg:table-cell">{u.phone}</TableCell>
      <TableCell className="hidden text-right tabular-nums lg:table-cell">{u._count.listings}</TableCell>
      <TableCell className="hidden text-right tabular-nums lg:table-cell">{u._count.inquiries}</TableCell>
      <TableCell className="hidden pl-6 text-sm text-muted-foreground lg:table-cell" suppressHydrationWarning>
        {fmt.format(new Date(u.createdAt))}
      </TableCell>
      <TableCell>
        <Switch
          checked={u.emailVerified}
          disabled={locked}
          onCheckedChange={(on) => save({ emailVerified: on }, on ? "verified" : "no longer verified")}
          aria-label={`Verify ${u.name}`}
        />
      </TableCell>
      <TableCell className="pr-4">
        <Switch checked={u.isBlocked} disabled={locked} onCheckedChange={(on) => save({ isBlocked: on }, on ? "blocked" : "unblocked")} aria-label={`Block ${u.name}`} />
      </TableCell>
    </TableRow>
  )
}
