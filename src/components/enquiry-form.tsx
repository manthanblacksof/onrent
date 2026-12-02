"use client"

import { useTransition } from "react"
import { ShieldCheck } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { api, errorMessage } from "@/lib/api"

type Props = { brokerId: string; brokerName: string; propertyId?: string; title?: string }

export function EnquiryForm({ brokerId, brokerName, propertyId, title }: Props) {
  const [pending, start] = useTransition()

  // Straight to the API from the browser so its rate limit counts per visitor.
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const target = propertyId ? { propertyId } : { brokerId }
    start(async () => {
      try {
        await api("/inquiries", { method: "POST", json: { ...Object.fromEntries(new FormData(form)), ...target } })
        form.reset()
        toast.success(`Enquiry sent to ${brokerName.split(" ")[0]}`, { description: "They'll call you or email their contact details shortly." })
      } catch (err) {
        toast.error(errorMessage(err))
      }
    })
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <Input name="name" required placeholder="Your name" autoComplete="name" aria-label="Your name" />
      <Input name="phone" type="tel" required pattern="[+0-9 \-]{8,}" placeholder="Phone number" autoComplete="tel" aria-label="Phone number" />
      <Input name="email" type="email" required placeholder="Email" autoComplete="email" aria-label="Email" />
      <Textarea
        name="message"
        rows={3}
        defaultValue={`Hi, I'm interested in ${title ? `"${title}"` : "your properties"}. Please share more details.`}
        aria-label="Message"
      />
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Sending…" : "Enquire now"}
      </Button>
      <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
        <ShieldCheck className="mt-px size-3.5 shrink-0" /> Your details go only to {brokerName.split(" ")[0]}. No spam, no middlemen.
      </p>
    </form>
  )
}
