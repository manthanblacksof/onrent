import { env } from "./env.ts"
import { HttpError } from "./middleware.ts"

// Plain text on purpose: guest-supplied names can't inject HTML.
export async function sendEmail(to: string, subject: string, text: string, replyTo?: string) {
  if (!env.RESEND_API_KEY) {
    if (env.NODE_ENV === "production") throw new HttpError(503, "Email is not configured")
    console.log(`[email:dev] to=${to} subject=${subject}\n${text}`)
    return
  }
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.EMAIL_FROM, to, subject, text, reply_to: replyTo }),
  })
  if (!r.ok) {
    console.error("email:", r.status, await r.text()) // log only: Resend's message can contain the account owner's address
    throw new HttpError(502, "We couldn't send the email. Try again later.")
  }
}
