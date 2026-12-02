"use client"

import { useEffect } from "react"
import { api } from "@/lib/api"

// Counts a view from the browser, so server renders and link prefetches don't.
export function ViewPing({ id }: { id: string }) {
  useEffect(() => {
    api(`/properties/${id}/view`, { method: "POST" }).catch(() => {})
  }, [id])
  return null
}
