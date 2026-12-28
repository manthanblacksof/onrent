"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Field } from "@/components/broker/auth-form"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { changePassword, startSession } from "@/lib/actions"
import { api, errorMessage } from "@/lib/api"
import type { Session } from "@/lib/catalog"

const NewPassword = () => (
  <>
    <Field name="password" label="New password" type="password" minLength={8} maxLength={72} autoComplete="new-password" placeholder="At least 8 characters" />
    <Field name="confirm" label="Repeat new password" type="password" minLength={8} maxLength={72} autoComplete="new-password" />
  </>
)

/** The form's values, or null (with a message) when the two new passwords differ. */
function read(form: HTMLFormElement) {
  const { confirm, ...body } = Object.fromEntries(new FormData(form)) as Record<string, string>
  if (body.password === confirm) return body
  toast.error("The new passwords don't match")
  return null
}

/** Step 1: ask for a code by email. Step 2: code + new password, which also signs in. */
export function ForgotPasswordForm() {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [email, setEmail] = useState("")

  const send = (to: string) =>
    start(async () => {
      try {
        await api("/auth/forgot-password", { method: "POST", json: { email: to } })
        setEmail(to)
        toast.success("Check your email", { description: "If it has an account, a code is on its way." })
      } catch (err) {
        toast.error(errorMessage(err))
      }
    })

  // Browser -> API directly, like sign-in, so the rate limit is per visitor
  function reset(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const body = read(e.currentTarget)
    if (!body) return
    start(async () => {
      try {
        const { session } = await api<{ session: Session }>("/auth/reset-password", { method: "POST", json: { ...body, email } })
        const r = await startSession(session)
        if (!r.ok) return void toast.error(r.error)
        toast.success("Password changed")
        router.push(r.data.role === "ADMIN" ? "/admin" : "/broker")
        router.refresh()
      } catch (err) {
        toast.error(errorMessage(err))
      }
    })
  }

  return (
    <>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">
        {email ? `Enter the 8-digit code sent to ${email}. It expires in 10 minutes.` : "We'll email you a code to set a new one."}
      </p>
      {email ? (
        <form key="reset" onSubmit={reset} className="space-y-4">
          <Field name="code" label="Code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{8}" maxLength={8} title="The 8 digits from the email" autoFocus />
          <NewPassword />
          <Button type="submit" className="h-10 w-full" disabled={pending}>
            {pending ? "Please wait…" : "Set new password"}
          </Button>
          <div className="flex justify-between">
            <Button type="button" variant="link" className="px-0" disabled={pending} onClick={() => setEmail("")}>
              Use another email
            </Button>
            <Button type="button" variant="link" className="px-0" disabled={pending} onClick={() => send(email)}>
              Resend code
            </Button>
          </div>
        </form>
      ) : (
        <form
          key="email"
          onSubmit={(e) => {
            e.preventDefault()
            send(String(new FormData(e.currentTarget).get("email")).trim())
          }}
          className="space-y-4"
        >
          <Field name="email" label="Email" type="email" placeholder="you@example.com" autoComplete="email" />
          <Button type="submit" className="h-10 w-full" disabled={pending}>
            {pending ? "Sending…" : "Send code"}
          </Button>
        </form>
      )}
      <p className="mt-4 text-center text-sm text-muted-foreground">
        Remembered it?{" "}
        <Link href="/broker/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </>
  )
}

export function ChangePasswordCard() {
  const [pending, start] = useTransition()

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const body = read(form)
    if (!body) return
    start(async () => {
      const r = await changePassword(body.current, body.password)
      if (!r.ok) return void toast.error(r.error)
      form.reset()
      toast.success("Password changed", { description: "Your other devices are signed out." })
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Change password</CardTitle>
        <CardDescription>This signs out your other devices.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="grid items-end gap-4 sm:grid-cols-3">
          <Field name="current" label="Current password" type="password" maxLength={72} autoComplete="current-password" />
          <NewPassword />
          <Button type="submit" variant="outline" className="sm:col-start-3 sm:justify-self-end" disabled={pending}>
            {pending ? "Saving…" : "Change password"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
