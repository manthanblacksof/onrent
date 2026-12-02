"use client"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

type Item = { value: string | null; label: string }

// shadcn Select that submits with plain forms. `any` adds an "Any" option that submits "" (filters).
export function Choice({
  id,
  name,
  items,
  defaultValue,
  any,
}: {
  id?: string
  name: string
  items: readonly Item[]
  defaultValue?: string
  any?: boolean
}) {
  const all = any ? [{ value: null, label: "Any" }, ...items] : items
  return (
    <Select name={name} items={all} defaultValue={defaultValue || null}>
      <SelectTrigger id={id} className="w-full">
        <SelectValue placeholder={any ? "Any" : "Select"} />
      </SelectTrigger>
      <SelectContent>
        {all.map((i) => (
          <SelectItem key={i.value ?? ""} value={i.value}>
            {i.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
