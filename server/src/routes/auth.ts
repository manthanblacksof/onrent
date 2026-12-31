import { createHash, randomInt, timingSafeEqual } from "node:crypto"
import { Router } from "express"
import type { Session } from "@supabase/supabase-js"
import { anonClient, prisma, supabase } from "../db.ts"
import { sendEmail } from "../email.ts"
import { auth, authLimiter, forgetTokens, HttpError, passwordLimiter } from "../middleware.ts"
import { canResetByEmail, ChangePassword, ForgotPassword, Login, profileChanges, ProfileUpdate, Refresh, ResetPassword, Signup, VerifyCode } from "../schemas.ts"
import { broker } from "../serialize.ts"

export const authRoutes = Router()

const tokens = (s: Session) => ({ access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at })

// Creates the Supabase auth user and the Profile row. With email confirmation on, session is null until the user confirms.
authRoutes.post("/signup", authLimiter, async (req, res) => {
  const { accountType, name, phone, email, password } = Signup.parse(req.body)
  const { data, error } = await anonClient().auth.signUp({ email, password })
  if (error?.code === "user_already_exists") throw new HttpError(409, "This email is already registered")
  if (error) throw new HttpError(400, error.message)
  // With email confirmation on, Supabase hides existing emails by returning a user with no identities instead
  if (!data.user || !data.user.identities?.length) throw new HttpError(409, "This email is already registered")
  try {
    const profile = await prisma.profile.create({ data: { id: data.user.id, email, name, phone, accountType } })
    res.status(201).json({ profile: broker(profile), session: data.session && tokens(data.session) })
  } catch (e) {
    await supabase.auth.admin.deleteUser(data.user.id) // no orphan auth user without a profile
    throw e
  }
})

authRoutes.post("/login", authLimiter, async (req, res) => {
  const { email, password } = Login.parse(req.body)
  const { data, error } = await anonClient().auth.signInWithPassword({ email, password })
  if (error) throw new HttpError(401, error.message)
  const profile = await prisma.profile.findUnique({ where: { id: data.user.id } })
  if (!profile) throw new HttpError(403, "No profile for this account")
  if (profile.isBlocked) throw new HttpError(403, "This account is blocked")
  res.json({ profile: broker(profile), session: tokens(data.session) })
})

authRoutes.post("/refresh", async (req, res) => {
  const { data, error } = await anonClient().auth.refreshSession(Refresh.parse(req.body))
  if (error || !data.session) throw new HttpError(401, "Session expired, sign in again")
  res.json({ session: tokens(data.session) })
})

authRoutes.post("/logout", auth, async (req, res) => {
  await supabase.auth.admin.signOut(req.token!)
  await forgetTokens(req.user!.id)
  res.status(204).end()
})

authRoutes.get("/me", auth, (req, res) => {
  res.json(broker(req.user!))
})

// ---- Emailed codes (OTP): verify email, reset password ----
// Limits are per account, not per IP: verify calls arrive from the Next server, so every visitor shares one IP.
const OTP_TTL = 10 * 60_000
const OTP_COOLDOWN = 60_000
const OTP_MAX_ATTEMPTS = 5
const sha256 = (s: string) => createHash("sha256").update(s).digest("hex")

/** Saves a new code (one per account, replacing the last) and returns it; null within the cooldown. */
async function newCode(profileId: string, digits: number) {
  const last = await prisma.emailOtp.findUnique({ where: { profileId } })
  if (last && Date.now() - last.createdAt.getTime() < OTP_COOLDOWN) return null
  const code = String(randomInt(0, 10 ** digits)).padStart(digits, "0")
  const row = { codeHash: sha256(code), attempts: 0, expiresAt: new Date(Date.now() + OTP_TTL), createdAt: new Date() }
  await prisma.emailOtp.upsert({ where: { profileId }, create: { profileId, ...row }, update: row })
  return code
}

/** Counts the try first, in one statement, so parallel guesses can't get past OTP_MAX_ATTEMPTS. */
async function checkCode(profileId: string, code: string): Promise<"ok" | "wrong" | "expired"> {
  const open = await prisma.emailOtp.updateMany({
    where: { profileId, expiresAt: { gt: new Date() }, attempts: { lt: OTP_MAX_ATTEMPTS } },
    data: { attempts: { increment: 1 } },
  })
  const otp = open.count ? await prisma.emailOtp.findUnique({ where: { profileId } }) : null
  if (!otp) return "expired"
  return timingSafeEqual(Buffer.from(sha256(code)), Buffer.from(otp.codeHash)) ? "ok" : "wrong"
}

authRoutes.post("/verify-email/send", auth, async (req, res) => {
  const me = req.user!
  if (me.emailVerified) throw new HttpError(409, "Email already verified")
  const code = await newCode(me.id, 6)
  if (!code) throw new HttpError(429, "Wait a minute before asking for a new code")
  await sendEmail(me.email, "Your OnRent verification code", `Your OnRent verification code is ${code}\n\nIt expires in 10 minutes. If you didn't ask for it, ignore this email.`)
  res.status(204).end()
})

authRoutes.post("/verify-email", auth, async (req, res) => {
  const { code } = VerifyCode.parse(req.body)
  const me = req.user!
  if (me.emailVerified) return void res.json(broker(me))
  const result = await checkCode(me.id, code)
  if (result !== "ok") throw new HttpError(400, result === "wrong" ? "Wrong code" : "Code expired, send a new one")
  const [profile] = await prisma.$transaction([
    prisma.profile.update({ where: { id: me.id }, data: { emailVerified: true } }),
    prisma.emailOtp.deleteMany({ where: { profileId: me.id } }),
  ])
  res.json(broker(profile))
})

// ---- Passwords ----
// Case-insensitive like Supabase sign-in. Compared again in JS because "_" and "%" are wildcards in the database match.
const accountFor = async (email: string) =>
  canResetByEmail(email) ? (await prisma.profile.findMany({ where: { email: { equals: email, mode: "insensitive" }, isBlocked: false } })).find((p) => p.email.toLowerCase() === email.toLowerCase()) : undefined

/** Supabase ends every session of the account on a password change, the caller's too, so this returns a new one. */
async function setPassword(p: { id: string; email: string }, password: string) {
  const changed = await supabase.auth.admin.updateUserById(p.id, { password })
  if (changed.error) throw new HttpError(400, changed.error.message)
  const { data, error } = await anonClient().auth.signInWithPassword({ email: p.email, password })
  if (error) throw new HttpError(400, "Password changed. Sign in with the new one.")
  await supabase.auth.admin.signOut(data.session.access_token, "others")
  await forgetTokens(p.id)
  return tokens(data.session)
}

// Always 204, sent before the lookup, so neither the answer nor its timing tells whether the email has an account.
authRoutes.post("/forgot-password", authLimiter, (req, res) => {
  const { email } = ForgotPassword.parse(req.body)
  res.status(204).end()
  void (async () => {
    const p = await accountFor(email)
    const code = p && (await newCode(p.id, 8))
    if (code) await sendEmail(p.email, "Reset your OnRent password", `Your code to set a new OnRent password is ${code}\n\nIt expires in 10 minutes. If you didn't ask for it, ignore this email: your password stays the same.`)
  })().catch((e) => console.error("forgot-password:", e))
})

authRoutes.post("/reset-password", authLimiter, async (req, res) => {
  const { email, code, password } = ResetPassword.parse(req.body)
  const p = await accountFor(email)
  // one message for every failure, for the same reason as above
  if (!p || (await checkCode(p.id, code)) !== "ok") throw new HttpError(400, "Wrong or expired code")
  const session = await setPassword(p, password)
  await prisma.emailOtp.deleteMany({ where: { profileId: p.id } })
  res.json({ session })
})

authRoutes.post("/change-password", auth, passwordLimiter, async (req, res) => {
  const { current, password } = ChangePassword.parse(req.body)
  const { error } = await anonClient().auth.signInWithPassword({ email: req.user!.email, password: current })
  if (error) throw new HttpError(400, error.code === "invalid_credentials" ? "Current password is wrong" : error.message) // not 401: that means a dead session
  res.json({ session: await setPassword(req.user!, password) })
})

authRoutes.patch("/me", auth, async (req, res) => {
  const data = profileChanges(req.user!.accountType, ProfileUpdate.parse(req.body))
  if (data.avatarPath && !data.avatarPath.startsWith(`${req.user!.id}/`)) throw new HttpError(400, "Upload the photo first")
  res.json(broker(await prisma.profile.update({ where: { id: req.user!.id }, data })))
})
