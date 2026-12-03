import { AuthForm } from "@/components/broker/auth-form"

export default function SignupPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">List your property for free</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">For owners and brokers. Takes less than a minute.</p>
      <AuthForm mode="signup" />
    </>
  )
}
