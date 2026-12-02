import { z } from "zod"

// Fail fast at boot on a missing or malformed variable instead of on the first request.
const Env = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().default(4000),
  CORS_ORIGIN: z.string().default("http://localhost:3000"), // comma-separated
  // Proxies in front of the API (Next's /api rewrite = 1), so rate limits key on the visitor IP from X-Forwarded-For.
  // ponytail: Next keeps a client-sent X-Forwarded-For, so in production put a proxy in front that overwrites it (Vercel / nginx do)
  TRUST_PROXY: z.coerce.number().int().default(1),
  DATABASE_URL: z.url(),
  SUPABASE_URL: z.url(),
  SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  STORAGE_BUCKET: z.string().default("property-images"),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default("OnRent <onboarding@resend.dev>"),
})

const parsed = Env.safeParse(process.env)
if (!parsed.success) {
  console.error("Invalid environment:\n" + z.prettifyError(parsed.error))
  process.exit(1)
}
export const env = parsed.data
