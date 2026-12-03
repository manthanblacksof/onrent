"use client"

import { useState } from "react"
import { Menu } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"

// Hamburger + slide-out panel for small screens. Closes when any link inside is tapped.
export function MobileMenu({ side = "left", className, children }: { side?: "left" | "right"; className?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button variant="ghost" size="icon" className={className} aria-label="Open menu" />}>
        <Menu />
      </SheetTrigger>
      <SheetContent
        side={side}
        className="w-64 gap-6 p-4"
        onClick={(e) => (e.target as Element).closest("a") && setOpen(false)}
      >
        <SheetTitle className="sr-only">Menu</SheetTitle>
        {children}
      </SheetContent>
    </Sheet>
  )
}
