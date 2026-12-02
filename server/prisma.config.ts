import { defineConfig, env } from "prisma/config"

try {
  process.loadEnvFile() // Prisma 7 no longer reads .env itself
} catch {}

// Migrations use the session pooler (DIRECT_URL); the app uses DATABASE_URL through the pg adapter (src/db.ts).
export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: { url: env("DIRECT_URL") },
})
