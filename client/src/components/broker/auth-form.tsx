"use client"

import { useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { startSession } from "@/lib/actions"
import { api, errorMessage } from "@/lib/api"
import type { Session } from "@/lib/catalog"

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const signup = mode === "signup"

  // Browser -> API directly (rate limit per visitor), then the tokens become httpOnly cookies via startSession.
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const body = Object.fromEntries(new FormData(e.currentTarget))
    start(async () => {
      try {
        const { session } = await api<{ session: Session | null }>(`/auth/${mode}`, { method: "POST", json: body })
        if (!session) return void toast.success("Check your email", { description: "Confirm your address, then sign in." })
        const r = await startSession(session)
        if (!r.ok) return void toast.error(r.error)
        router.push(r.data.role === "ADMIN" ? "/admin" : "/broker") // admins land on the admin dashboard
        router.refresh()
      } catch (err) {
        toast.error(errorMessage(err))
      }
    })
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {signup && (
        <>
          <Field id="name" label="Full name" placeholder="Rahul Mehta" autoComplete="name" />
          <Field id="phone" label="Phone (kept private)" type="tel" placeholder="+91 98765 43210" autoComplete="tel" />
        </>
      )}
      <Field id="email" label="Email" type="email" placeholder="you@example.com" autoComplete="email" />
      <Field
        id="password"
        label="Password"
        type="password"
        minLength={8}
        autoComplete={signup ? "new-password" : "current-password"}
      />
      <Button type="submit" className="h-10 w-full" disabled={pending}>
        {pending ? "Please wait…" : signup ? "Create account" : "Sign in"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        {signup ? "Already have an account? " : "New to OnRent? "}
        <Link href={signup ? "/broker/login" : "/broker/signup"} className="font-medium text-primary hover:underline">
          {signup ? "Sign in" : "Create one"}
        </Link>
      </p>
    </form>
  )
}

function Field({ id, label, ...props }: { id: string; label: string } & React.ComponentProps<"input">) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={id} required className="h-10" {...props} />
    </div>
  )
}
