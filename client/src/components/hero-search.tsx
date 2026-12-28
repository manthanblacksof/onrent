"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { StateCityPicker } from "@/components/state-city-picker"
import { CATEGORIES, type Category, type City } from "@/lib/catalog"

export function HeroSearch({ cities }: { cities: City[] }) {
  const router = useRouter()
  const [category, setCategory] = useState<Category | "ALL">("ALL")

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const u = new URLSearchParams(category === "ALL" ? {} : { category })
    for (const k of ["state", "city", "q"]) {
      const v = f.get(k)?.toString().trim()
      if (v) u.set(k, v)
    }
    router.push(`/properties${u.size ? `?${u}` : ""}`)
  }

  return (
    <div className="w-full max-w-3xl rounded-xl bg-background p-2 shadow-float">
      <Tabs value={category} onValueChange={(v) => setCategory(v as typeof category)} className="overflow-x-auto p-1">
        <TabsList className="bg-transparent">
          {[{ value: "ALL", label: "All" }, ...CATEGORIES].map((c) => (
            <TabsTrigger key={c.value} value={c.value} className="px-3 data-active:bg-primary data-active:text-primary-foreground">
              {c.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <form onSubmit={onSubmit} className="flex flex-col gap-2 p-1 md:flex-row md:items-center">
        <StateCityPicker cities={cities} className="md:w-96 md:shrink-0" inputClassName="h-12 rounded-lg border-0 bg-muted/60" />
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            name="q"
            placeholder="Locality or keyword, e.g. Bandra, villa"
            className="h-12 w-full rounded-lg bg-muted/60 pr-3 pl-10 text-sm outline-none focus:ring-2 focus:ring-ring/40"
          />
        </div>
        <Button type="submit" className="h-12 px-6">
          Search
        </Button>
      </form>
    </div>
  )
}
