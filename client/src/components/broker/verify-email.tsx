"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { BadgeCheck, MailCheck } from "lucide-react"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { sendVerifyCode, verifyEmail } from "@/lib/actions"

/** "Verified" or "Verify profile" tag; the unverified one links to settings. */
export function VerifyTag({ verified }: { verified: boolean }) {
  if (verified)
    return (
      <Badge variant="secondary">
        <BadgeCheck className="fill-blue-500 text-white" /> Verified
      </Badge>
    )
  return <Badge variant="destructive" render={<Link href="/broker/settings#verify" />}>Verify profile</Badge>
}

/** Settings card: send a 6-digit code to the broker's email, then enter it. */
export function VerifyEmailCard({ email, verified }: { email: string; verified: boolean }) {
  const [pending, start] = useTransition()
  const [sent, setSent] = useState(false)

  const send = () =>
    start(async () => {
      const r = await sendVerifyCode()
      if (!r.ok) return void toast.error(r.error)
      setSent(true)
      toast.success("Code sent", { description: `Check ${email}` })
    })

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const code = String(new FormData(e.currentTarget).get("code") ?? "").trim()
    start(async () => {
      const r = await verifyEmail(code)
      if (!r.ok) return void toast.error(r.error)
      toast.success("Email verified", { description: "You now have the blue tick and can post listings." })
    })
  }

  return (
    <Card id="verify" className="scroll-mt-20">
      <CardHeader>
        <CardTitle>Email verification</CardTitle>
        <CardDescription>
          {verified ? "Your profile shows the blue tick." : "Verify your email to get the blue tick and start posting listings."}
        </CardDescription>
        <CardAction>
          <VerifyTag verified={verified} />
        </CardAction>
      </CardHeader>
      {!verified && (
        <CardContent>
          {sent ? (
            <form onSubmit={onSubmit} className="flex flex-wrap gap-2">
              <Input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required placeholder="6-digit code" aria-label="Verification code" className="h-9 w-40 tracking-widest" />
              <Button type="submit" disabled={pending}>{pending ? "Checking…" : "Verify"}</Button>
              <Button type="button" variant="ghost" disabled={pending} onClick={send}>Resend code</Button>
            </form>
          ) : (
            <Button onClick={send} disabled={pending} className="max-w-full">
              <MailCheck /> <span className="truncate">{pending ? "Sending…" : `Send code to ${email}`}</span>
            </Button>
          )}
        </CardContent>
      )}
    </Card>
  )
}

/** Popup shown instead of the listing form until the broker verifies. */
export function VerifyFirstDialog() {
  const router = useRouter()
  return (
    <AlertDialog defaultOpen onOpenChange={(open) => !open && router.push("/broker")}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia>
            <MailCheck />
          </AlertDialogMedia>
          <AlertDialogTitle>Verify your profile first</AlertDialogTitle>
          <AlertDialogDescription>Confirm your email with a one-time code to get the blue tick. Then you can post listings.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Not now</AlertDialogCancel>
          <Link href="/broker/settings#verify" className={buttonVariants()}>Verify now</Link>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
