"use client"

import { useMemo, useState } from "react"
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from "@/components/ui/combobox"
import type { City } from "@/lib/catalog"
import { INDIA_DISTRICTS, INDIA_STATES } from "@/lib/india"
import { cn } from "@/lib/utils"

const byName = (a: string, b: string) => a.localeCompare(b)
const ADD = "\u0000add:" // prefix marking the "Use “…”" item for a typed city

/**
 * Searchable state, then a city list narrowed to that state, submitted as `state` and `city` with the form.
 * Cities = the state's districts + cities that already have listings there; anything else can be typed in.
 */
export function StateCityPicker({
  cities = [],
  defaultState,
  defaultCity,
  required,
  className,
  inputClassName,
  onChange,
}: {
  cities?: City[]
  defaultState?: string
  defaultCity?: string
  required?: boolean
  className?: string
  inputClassName?: string
  onChange?: (state: string | null, city: string | null) => void // fires when either is picked or cleared
}) {
  const [state, setState] = useState<string | null>(defaultState || null)
  const [city, setCity] = useState<string | null>(defaultCity || null)
  const [typed, setTyped] = useState("")

  const options = useMemo(() => {
    if (!state) return []
    const live = cities.filter((c) => c.state === state).map((c) => c.name)
    const all = [...new Set([...live, ...(INDIA_DISTRICTS[state] ?? []), ...(city ? [city] : [])])].sort(byName)
    const t = typed.trim()
    return t && !all.some((c) => c.toLowerCase() === t.toLowerCase()) ? [...all, ADD + t] : all
  }, [cities, state, city, typed])

  return (
    <div className={cn("grid gap-2 sm:grid-cols-2", className)}>
      <Combobox
        name="state"
        required={required}
        items={INDIA_STATES}
        value={state}
        onValueChange={(s: string | null) => {
          setState(s)
          setCity(null)
          onChange?.(s, null)
        }}
      >
        <ComboboxInput placeholder="State" aria-label="State" required={required} showClear={!!state} className={cn("w-full", inputClassName)} />
        <ComboboxContent>
          <ComboboxEmpty>No state found</ComboboxEmpty>
          <ComboboxList>
            {(s: string) => (
              <ComboboxItem key={s} value={s}>
                {s}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>

      <Combobox
        name="city"
        required={required}
        items={options}
        value={city}
        onValueChange={(c: string | null) => {
          const v = c?.startsWith(ADD) ? c.slice(ADD.length) : c
          setCity(v)
          onChange?.(state, v)
        }}
        onInputValueChange={setTyped}
        itemToStringLabel={(c: string) => (c.startsWith(ADD) ? c.slice(ADD.length) : c)}
        disabled={!state}
      >
        <ComboboxInput
          placeholder={state ? "City" : "Pick a state first"}
          aria-label="City"
          required={required}
          disabled={!state}
          showClear={!!city}
          className={cn("w-full", inputClassName)}
        />
        <ComboboxContent>
          <ComboboxEmpty>Type a city name</ComboboxEmpty>
          <ComboboxList>
            {(c: string) => (
              <ComboboxItem key={c} value={c}>
                {c.startsWith(ADD) ? `Use “${c.slice(ADD.length)}”` : c}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  )
}
