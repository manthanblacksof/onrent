import { AuthForm } from "@/components/broker/auth-form"

export default function LoginPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">Sign in to manage your listings and enquiries.</p>
      <AuthForm mode="login" />
    </>
  )
}
