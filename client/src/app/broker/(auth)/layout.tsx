import Image from "next/image"
import { Logo } from "@/components/site-header"
import { img } from "@/lib/catalog"

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col p-6 sm:p-10">
        <Logo />
        <div className="flex flex-1 items-center justify-center py-6 lg:py-10">
          <div className="w-full max-w-sm">{children}</div>
        </div>
      </div>
      <div className="relative order-first h-56 sm:h-72 lg:order-none lg:h-auto">
        <Image src={img("1600585154340-be6161a56a0c", 1200)} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-scrim/70 to-transparent" />
        <blockquote className="absolute inset-x-5 bottom-5 max-w-md text-on-scrim lg:inset-x-10 lg:bottom-10">
          <p className="text-base font-medium lg:text-xl">&ldquo;Got 30+ genuine enquiries in my first week. The dashboard makes follow-ups effortless.&rdquo;</p>
          <footer className="mt-2 text-xs text-on-scrim/70 lg:mt-3 lg:text-sm">— Rahul Mehta, Mehta Realty</footer>
        </blockquote>
      </div>
    </div>
  )
}
