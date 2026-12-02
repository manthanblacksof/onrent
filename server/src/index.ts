import cors from "cors"
import express from "express"
import helmet from "helmet"
import { env } from "./env.ts"
import { prisma, supabase } from "./db.ts"
import { errorHandler, notFound } from "./middleware.ts"
import { adminRoutes } from "./routes/admin.ts"
import { authRoutes } from "./routes/auth.ts"
import { brokerRoutes } from "./routes/broker.ts"
import { publicRoutes } from "./routes/public.ts"

const app = express()
app.set("trust proxy", env.TRUST_PROXY)
app.disable("x-powered-by")
app.use(helmet())
// The site reaches the API through its own /api rewrite (same origin). CORS only matters for direct browser calls:
// the CORS_ORIGIN list, plus any localhost port in development.
const origins: (string | RegExp)[] = env.CORS_ORIGIN.split(",").map((s) => s.trim())
if (env.NODE_ENV !== "production") origins.push(/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/)
app.use(cors({ origin: origins }))
app.use(express.json({ limit: "100kb" }))

app.get("/health", async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`
  res.json({ ok: true })
})
app.use("/api", publicRoutes)
app.use("/api/auth", authRoutes)
app.use("/api/broker", brokerRoutes)
app.use("/api/admin", adminRoutes)
app.use(notFound)
app.use(errorHandler)

// Public photo bucket, created on first boot. Errors other than "already exists" are just logged.
const { error } = await supabase.storage.createBucket(env.STORAGE_BUCKET, {
  public: true,
  fileSizeLimit: "5MB",
  allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/avif"],
})
if (error && !/already exists/i.test(error.message)) console.error("storage bucket:", error.message)

app.listen(env.PORT, () => console.log(`API on http://localhost:${env.PORT}`))
