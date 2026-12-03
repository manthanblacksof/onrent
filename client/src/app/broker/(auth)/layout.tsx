import Image from "next/image"
import { Logo } from "@/components/site-header"
import { img } from "@/lib/catalog"

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col p-6 sm:p-10">
        <Logo />
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">{children}</div>
        </div>
      </div>
      <div className="relative hidden lg:block">
        <Image src={img("1600585154340-be6161a56a0c", 1200)} alt="" fill sizes="50vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-scrim/70 to-transparent" />
        <blockquote className="absolute bottom-10 left-10 max-w-md text-on-scrim">
          <p className="text-xl font-medium">&ldquo;Got 30+ genuine enquiries in my first week. The dashboard makes follow-ups effortless.&rdquo;</p>
          <footer className="mt-3 text-sm text-on-scrim/70">— Rahul Mehta, Mehta Realty</footer>
        </blockquote>
      </div>
    </div>
  )
}
