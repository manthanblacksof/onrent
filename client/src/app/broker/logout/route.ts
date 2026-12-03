import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { ACCESS, REFRESH } from "@/lib/api"

// Server Components can't clear cookies, so a rejected session is sent here (see authed() in lib/server.ts).
export async function GET() {
  const jar = await cookies()
  jar.delete(ACCESS)
  jar.delete(REFRESH)
  redirect("/broker/login")
}
