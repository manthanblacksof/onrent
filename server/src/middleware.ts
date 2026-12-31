import type { ErrorRequestHandler, RequestHandler } from "express"
import rateLimit from "express-rate-limit"
import { MulterError } from "multer"
import { ZodError } from "zod"
import { prisma, supabase } from "./db.ts"
import type { Profile, Role } from "./generated/prisma/client.ts"

declare global {
  namespace Express {
    interface Request {
      user?: Profile
      token?: string
    }
  }
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

// Supabase's answer per access token, kept for a minute: asking takes ~0.6 s and one dashboard page makes several calls.
// Only "whose token is this" is remembered; the profile (role, blocked) is read on every request.
// ponytail: in this process only. With several API instances, a signed-out token can live up to a minute on the others.
const VERIFIED_MS = 60_000
const verified = new Map<string, { userId: Promise<string | null>; until: number }>()

function userIdFor(token: string) {
  const now = Date.now()
  const hit = verified.get(token)
  if (hit && hit.until > now) return hit.userId
  for (const [t, v] of verified) if (v.until <= now) verified.delete(t)
  const userId = supabase.auth.getUser(token).then(({ data, error }) => (error ? null : (data.user?.id ?? null)))
  verified.set(token, { userId, until: now + VERIFIED_MS })
  const drop = () => verified.delete(token) // never remember a failure: it may be a network blip
  userId.then((id) => id ?? drop(), drop)
  return userId
}

/** Call whenever sessions end (logout, password change), so their tokens stop working at once. */
export async function forgetTokens(userId: string) {
  for (const [t, v] of verified) if ((await v.userId.catch(() => null)) === userId) verified.delete(t)
}

// Verifies the Supabase access token (Authorization: Bearer <jwt>) and loads the Profile.
export const auth: RequestHandler = async (req, _res, next) => {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1]
  if (!token) throw new HttpError(401, "Not signed in")
  const id = await userIdFor(token)
  if (!id) throw new HttpError(401, "Session expired, sign in again")
  const profile = await prisma.profile.findUnique({ where: { id } })
  if (!profile) throw new HttpError(403, "No profile for this account")
  if (profile.isBlocked) throw new HttpError(403, "This account is blocked")
  req.user = profile
  req.token = token
  next()
}

export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) throw new HttpError(403, "Not allowed")
    next()
  }

const limiter = (limit: number) =>
  rateLimit({ windowMs: 15 * 60_000, limit, standardHeaders: "draft-8", legacyHeaders: false, message: { error: "Too many requests, try again later" } })
export const authLimiter = limiter(20)
// per account, after auth(): these calls come from the Next server, so they all share one IP
export const passwordLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 10, standardHeaders: "draft-8", legacyHeaders: false, keyGenerator: (req) => req.user!.id, message: { error: "Too many tries, wait 15 minutes" } })
export const inquiryLimiter = limiter(10)
export const reviewLimiter = limiter(10)
export const viewLimiter = limiter(300)

export const notFound: RequestHandler = (req) => {
  throw new HttpError(404, `No route ${req.method} ${req.path}`)
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError)
    return res.status(400).json({ error: "Validation failed", issues: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })) })
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message })
  if (err instanceof MulterError) return res.status(400).json({ error: err.message })
  if (err?.type === "entity.parse.failed") return res.status(400).json({ error: "Malformed JSON body" })
  if (err?.type === "entity.too.large") return res.status(413).json({ error: "Body too large" })
  if (err?.code === "P2025") return res.status(404).json({ error: "Not found" }) // Prisma: record not found
  if (err?.code === "P2002") return res.status(409).json({ error: "Already exists" }) // Prisma: unique violation
  console.error(err)
  res.status(500).json({ error: "Something went wrong" })
}
