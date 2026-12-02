"use client"

import { useState, useTransition } from "react"
import Image from "next/image"
import Link from "next/link"
import { Camera, ExternalLink } from "lucide-react"
import { toast } from "sonner"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { saveProfile, uploadPhoto } from "@/lib/actions"
import { initials, type Me } from "@/lib/catalog"

export function ProfileForm({ me }: { me: Me }) {
  const [saving, start] = useTransition()
  const [photo, setPhoto] = useState<{ file: File; src: string }>()
  const avatar = photo?.src ?? me.avatarUrl

  function pick(file?: File) {
    if (!file) return
    if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type)) return toast.error("Use a JPEG, PNG, WebP or AVIF image")
    if (file.size > 5 * 1024 * 1024) return toast.error("Photo must be under 5 MB")
    if (photo) URL.revokeObjectURL(photo.src)
    setPhoto({ file, src: URL.createObjectURL(file) })
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const text = (k: string) => String(f.get(k) ?? "").trim()
    start(async () => {
      const body: Record<string, unknown> = {
        name: text("name"),
        phone: text("phone"),
        agency: text("agency") || null,
        city: text("city") || null,
        experienceYears: Number(text("experienceYears") || 0),
        dealsClosed: Number(text("dealsClosed") || 0),
      }
      if (photo) {
        const fd = new FormData()
        fd.append("photos", photo.file)
        const up = await uploadPhoto(fd)
        if (!up.ok) return void toast.error(up.error)
        body.avatarPath = up.data.path
      }
      const r = await saveProfile(body)
      if (!r.ok) return void toast.error(r.error)
      setPhoto(undefined)
      toast.success("Profile saved")
    })
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Public profile</CardTitle>
          <CardDescription>Shown on your listings and on the home page broker cards.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center gap-4">
            <div className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-full bg-primary/10 text-xl font-semibold text-primary">
              {avatar ? (
                // blob: previews can't go through next/image
                // eslint-disable-next-line @next/next/no-img-element
                photo ? <img src={avatar} alt="" className="size-full object-cover" /> : <Image src={avatar} alt="" fill sizes="80px" className="object-cover" />
              ) : (
                initials(me.name)
              )}
            </div>
            <label className={buttonVariants({ variant: "outline", className: "cursor-pointer" })}>
              <Camera /> {avatar ? "Change photo" : "Add photo"}
              <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="name" label="Full name" defaultValue={me.name} required maxLength={80} autoComplete="name" />
            <Field id="agency" label="Agency" defaultValue={me.agency ?? ""} maxLength={80} placeholder="e.g. Mehta Realty" autoComplete="organization" />
            <Field id="city" label="City" defaultValue={me.city ?? ""} maxLength={60} placeholder="e.g. Pune" />
            <div className="grid grid-cols-2 gap-4">
              <Field id="experienceYears" label="Years experience" type="number" min={0} max={80} defaultValue={me.experienceYears} />
              <Field id="dealsClosed" label="Deals closed" type="number" min={0} max={100000} defaultValue={me.dealsClosed} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Private contact</CardTitle>
          <CardDescription>Only sent to a buyer when you click &ldquo;Email my details&rdquo; on an enquiry.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field id="phone" label="Phone" type="tel" defaultValue={me.phone} required pattern="\+?[0-9 \-]{8,20}" autoComplete="tel" />
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" value={me.email} disabled />
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap justify-end gap-2">
        <Link href={`/brokers/${me.id}`} target="_blank" className={buttonVariants({ variant: "outline", size: "lg" })}>
          View public profile <ExternalLink />
        </Link>
        <Button type="submit" size="lg" className="px-5" disabled={saving}>
          {saving ? "Saving…" : "Save profile"}
        </Button>
      </div>
    </form>
  )
}

function Field({ id, label, ...props }: { id: string; label: string } & React.ComponentProps<"input">) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={id} {...props} />
    </div>
  )
}
