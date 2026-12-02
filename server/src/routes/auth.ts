import { Router } from "express"
import type { Session } from "@supabase/supabase-js"
import { anonClient, prisma, supabase } from "../db.ts"
import { auth, authLimiter, HttpError } from "../middleware.ts"
import { Login, ProfileUpdate, Refresh, Signup } from "../schemas.ts"
import { broker } from "../serialize.ts"

export const authRoutes = Router()

const tokens = (s: Session) => ({ access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at })

// Creates the Supabase auth user and the Profile row. With email confirmation on, session is null until the user confirms.
authRoutes.post("/signup", authLimiter, async (req, res) => {
  const { name, phone, email, password } = Signup.parse(req.body)
  const { data, error } = await anonClient().auth.signUp({ email, password })
  if (error?.code === "user_already_exists") throw new HttpError(409, "This email is already registered")
  if (error) throw new HttpError(400, error.message)
  // With email confirmation on, Supabase hides existing emails by returning a user with no identities instead
  if (!data.user || !data.user.identities?.length) throw new HttpError(409, "This email is already registered")
  try {
    const profile = await prisma.profile.create({ data: { id: data.user.id, email, name, phone } })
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
  res.status(204).end()
})

authRoutes.get("/me", auth, (req, res) => {
  res.json(broker(req.user!))
})

authRoutes.patch("/me", auth, async (req, res) => {
  const data = ProfileUpdate.parse(req.body)
  if (data.avatarPath && !data.avatarPath.startsWith(`${req.user!.id}/`)) throw new HttpError(400, "Upload the photo first")
  res.json(broker(await prisma.profile.update({ where: { id: req.user!.id }, data })))
})
