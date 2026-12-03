"use client"

import { useSyncExternalStore } from "react"

// Guest favorites live in localStorage; no account needed. Key stays "shortlist" so existing saves survive the rename.
const KEY = "shortlist"
const listeners = new Set<() => void>()
let cache: string | null = null
let ids: string[] = []

function read(): string[] {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(KEY)
  } catch {}
  if (raw !== cache) {
    cache = raw
    try {
      ids = raw ? JSON.parse(raw) : []
    } catch {
      ids = []
    }
  }
  return ids
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  window.addEventListener("storage", cb) // sync across tabs
  return () => {
    listeners.delete(cb)
    window.removeEventListener("storage", cb)
  }
}

const EMPTY: string[] = []

export function useShortlist() {
  const list = useSyncExternalStore(subscribe, read, () => EMPTY)
  const toggle = (id: string) => {
    const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {}
    listeners.forEach((l) => l())
  }
  return { list, has: (id: string) => list.includes(id), toggle }
}
