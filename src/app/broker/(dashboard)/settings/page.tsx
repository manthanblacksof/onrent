import { Suspense } from "react"
import { ProfileForm } from "@/components/broker/profile-form"
import { getMe } from "@/lib/server"

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Profile settings</h1>
        <p className="text-muted-foreground">This is what buyers see on your public profile. Your phone and email stay private.</p>
      </div>
      <Suspense fallback={<div className="surface h-96 animate-pulse" />}>
        <Form />
      </Suspense>
    </div>
  )
}

async function Form() {
  const me = await getMe()
  return me && <ProfileForm me={me} />
}
