"use client"

import { useState, useTransition } from "react"
import { Star } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { reviewPosted } from "@/lib/actions"
import { api, errorMessage } from "@/lib/api"
import type { Review } from "@/lib/catalog"
import { cn } from "@/lib/utils"

const fmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" })

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex", className)} role="img" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={cn("size-4", n <= Math.round(value) ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40")} />
      ))}
    </span>
  )
}

export function BrokerReviews({ brokerId, brokerName, reviews }: { brokerId: string; brokerName: string; reviews: Review[] }) {
  const [list, setList] = useState(reviews)
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [pending, start] = useTransition()

  // Straight to the API from the browser so its rate limit counts per visitor.
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const f = new FormData(form)
    const body = { name: String(f.get("name")), rating, comment: String(f.get("comment") ?? "") }
    start(async () => {
      try {
        const { id } = await api<{ id: string }>(`/brokers/${brokerId}/reviews`, { method: "POST", json: body })
        setList((l) => [{ id, ...body, comment: body.comment.trim() || null, createdAt: new Date().toISOString() }, ...l])
        form.reset()
        setRating(0)
        toast.success("Thanks for your review")
        await reviewPosted()
      } catch (err) {
        toast.error(errorMessage(err))
      }
    })
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div className="space-y-4">
        {list.length === 0 && <p className="text-muted-foreground">No reviews yet. Worked with {brokerName.split(" ")[0]}? Be the first to rate them.</p>}
        {list.map((r) => (
          <div key={r.id} className="surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium">{r.name}</p>
              <time suppressHydrationWarning className="text-xs text-muted-foreground">{fmt.format(new Date(r.createdAt))}</time>
            </div>
            <Stars value={r.rating} className="mt-1" />
            {r.comment && <p className="mt-2 text-sm whitespace-pre-line text-muted-foreground">{r.comment}</p>}
          </div>
        ))}
      </div>

      <form onSubmit={onSubmit} className="surface h-fit space-y-3 p-5">
        <p className="font-medium">Rate {brokerName.split(" ")[0]}</p>
        <div className="flex gap-1" role="radiogroup" aria-label="Rating" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              onClick={() => setRating(n)}
              onMouseEnter={() => setHover(n)}
              className="rounded p-0.5 transition hover:scale-110"
            >
              <Star className={cn("size-7", n <= (hover || rating) ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40")} />
            </button>
          ))}
        </div>
        <Input name="name" required maxLength={80} placeholder="Your name" autoComplete="name" aria-label="Your name" />
        <Textarea name="comment" rows={3} maxLength={1000} placeholder="How was your experience? (optional)" aria-label="Comment" />
        <Button type="submit" className="w-full" disabled={pending || !rating}>
          {pending ? "Posting…" : "Post review"}
        </Button>
      </form>
    </div>
  )
}
