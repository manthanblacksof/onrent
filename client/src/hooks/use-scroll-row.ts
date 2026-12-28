import { useLayoutEffect, useRef, useState } from "react"

/** A horizontal scroller with arrows: which sides have more to show, and a smooth scroll by px. */
export function useScrollRow() {
  const ref = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState({ left: false, right: false })
  const measure = () => {
    const el = ref.current
    if (!el) return
    const left = el.scrollLeft > 1
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1
    setMore((m) => (m.left === left && m.right === right ? m : { left, right }))
  }
  useLayoutEffect(() => {
    const ro = new ResizeObserver(measure) // also fires once on observe
    ro.observe(ref.current!)
    return () => ro.disconnect()
  }, [])
  const scrollBy = (px: number) => ref.current?.scrollBy({ left: px, behavior: "smooth" })
  return { ref, more, measure, scrollBy }
}
