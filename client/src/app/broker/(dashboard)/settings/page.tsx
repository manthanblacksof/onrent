import { Suspense } from "react"
import { ChangePasswordCard } from "@/components/broker/password-forms"
import { ProfileForm } from "@/components/broker/profile-form"
import { VerifyEmailCard } from "@/components/broker/verify-email"
import { FormSkeleton } from "@/components/skeletons"
import { getMe } from "@/lib/server"

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Profile settings</h1>
        <p className="text-muted-foreground">This is what buyers see on your public profile. Your phone and email stay private.</p>
      </div>
      <Suspense fallback={<FormSkeleton cards={2} />}>
        <Form />
      </Suspense>
    </div>
  )
}

async function Form() {
  const me = await getMe()
  return (
    me && (
      <div className="space-y-6">
        <VerifyEmailCard email={me.email} verified={me.emailVerified} />
        <ProfileForm me={me} />
        <ChangePasswordCard />
      </div>
    )
  )
}
