"use client"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

type Item = { value: string | null; label: string }

// shadcn Select that submits with plain forms. `any` adds an option that submits "" (filters); a string names it ("Any type").
export function Choice({
  id,
  name,
  items,
  defaultValue,
  any,
  label,
  onValueChange,
}: {
  id?: string
  name: string
  items: readonly Item[]
  defaultValue?: string
  any?: boolean | string
  label?: string // aria-label, when there is no <Label>
  onValueChange?: (value: string | null) => void
}) {
  const anyLabel = typeof any === "string" ? any : "Any"
  const all = any ? [{ value: null, label: anyLabel }, ...items] : items
  return (
    <Select name={name} items={all} defaultValue={defaultValue || null} onValueChange={(v) => onValueChange?.(v as string | null)}>
      <SelectTrigger id={id} aria-label={label} className="w-full">
        <SelectValue placeholder={any ? anyLabel : "Select"} />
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
