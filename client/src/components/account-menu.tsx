"use client"

import Link from "next/link"
import { LayoutDashboard, LogOut, Plus, ShieldCheck, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { logout } from "@/lib/actions"
import { initials, userLabel, type Me } from "@/lib/catalog"

export function AccountMenu({ me }: { me: Me }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="rounded-full" aria-label="Account" />}>
        <span className="grid size-8 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary">{initials(me.name)}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <p className="font-medium text-foreground">{me.name}</p>
            <p className="text-xs font-normal">{me.email}</p>
            <p className="text-xs font-normal">{userLabel(me)} account</p>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href={`/brokers/${me.id}`} />}>
          <User /> Profile
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/broker" />}>
          <LayoutDashboard /> My dashboard
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/broker/listings/new" />}>
          <Plus /> List property
        </DropdownMenuItem>
        {me.role === "ADMIN" && (
          <DropdownMenuItem render={<Link href="/admin" />}>
            <ShieldCheck /> Admin dashboard
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={() => logout()}>
          <LogOut /> Logout
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
