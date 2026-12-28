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

// Verifies the Supabase access token (Authorization: Bearer <jwt>) and loads the Profile.
// ponytail: getUser is a network call per request; switch to supabase.auth.getClaims (local JWKS verify) if latency matters
export const auth: RequestHandler = async (req, _res, next) => {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1]
  if (!token) throw new HttpError(401, "Not signed in")
  const { data, error } = await supabase.auth.getUser(token)
  if (error || !data.user) throw new HttpError(401, "Session expired, sign in again")
  const profile = await prisma.profile.findUnique({ where: { id: data.user.id } })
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
