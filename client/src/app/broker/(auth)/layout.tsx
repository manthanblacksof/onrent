import Image from "next/image"
import { SiteFooter } from "@/components/site-footer"
import { Logo } from "@/components/site-header"
import { img } from "@/lib/catalog"

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="grid min-h-svh max-lg:grid-rows-[auto_1fr] lg:grid-cols-2">
        <div className="flex flex-col p-6 sm:p-10">
          <Logo />
          <div className="flex flex-1 items-center justify-center py-6 lg:py-10">
            <div className="w-full max-w-sm">{children}</div>
          </div>
        </div>
        <div className="relative order-first h-56 sm:h-72 lg:order-none lg:h-auto">
          <Image src={img("1600585154340-be6161a56a0c", 1200)} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
      </div>
      <SiteFooter />
    </>
  )
}
