import { PrismaPg } from "@prisma/adapter-pg"
import { createClient } from "@supabase/supabase-js"
import { env } from "./env.ts"
import { PrismaClient } from "./generated/prisma/client.ts"

// Idle connections stay open 5 min (pg closes them after 10 s): reconnecting costs several round trips to the database
export const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: env.DATABASE_URL, idleTimeoutMillis: 300_000 }) })

const noSession = { auth: { persistSession: false, autoRefreshToken: false } }

// Service-role client: storage, token verification, admin calls. Never sign in with it, a session would replace the service key.
export const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, noSession)

// Fresh anon client per sign-in/sign-up so user sessions never leak between requests.
export const anonClient = () => createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, noSession)

export const storage = () => supabase.storage.from(env.STORAGE_BUCKET)
export const publicUrl = (path: string) => storage().getPublicUrl(path).data.publicUrl
