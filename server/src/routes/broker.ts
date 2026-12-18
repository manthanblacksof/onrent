import { randomUUID } from "node:crypto"
import { Router } from "express"
import multer from "multer"
import { sendEmail } from "../email.ts"
import { prisma, publicUrl, storage } from "../db.ts"
import type { Prisma } from "../generated/prisma/client.ts"
import { auth, HttpError, requireRole } from "../middleware.ts"
import { Id, InquiryList, ListingInput, Page, StatusToggle } from "../schemas.ts"
import { page, property, propertyInclude, skipTake } from "../serialize.ts"

export const brokerRoutes = Router()
brokerRoutes.use(auth, requireRole("BROKER", "ADMIN"))

const IMAGE_EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" }
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 20 },
  fileFilter: (_req, f, cb) => cb(null, f.mimetype in IMAGE_EXT),
})

// Removing storage objects is best-effort: a leftover file is harmless, a failed request isn't worth it.
const removeFiles = (paths: string[]) => paths.length && storage().remove(paths).catch((e) => console.error("storage cleanup", e))

// ---- Dashboard overview ----
brokerRoutes.get("/stats", async (req, res) => {
  const ownerId = req.user!.id
  const [byStatus, byCategory, inquiries, unread, recent] = await Promise.all([
    prisma.property.groupBy({ by: ["status"], where: { ownerId }, _count: { _all: true } }),
    prisma.property.groupBy({ by: ["category"], where: { ownerId }, _count: { _all: true } }),
    prisma.inquiry.count({ where: { brokerId: ownerId } }),
    prisma.inquiry.count({ where: { brokerId: ownerId, isRead: false } }),
    prisma.inquiry.findMany({ where: { brokerId: ownerId }, orderBy: { createdAt: "desc" }, take: 4, include: { property: { select: { id: true, title: true } } } }),
  ])
  const count = Object.fromEntries(byStatus.map((s) => [s.status, s._count._all]))
  res.json({
    activeListings: count.ACTIVE ?? 0,
    hiddenListings: count.INACTIVE ?? 0,
    byCategory: Object.fromEntries(byCategory.map((c) => [c.category, c._count._all])),
    inquiries,
    unread,
    recentInquiries: recent,
  })
})

// ---- Photos: upload first, then send the returned paths in the listing body (first = cover) ----
// ponytail: uploads never attached to a listing stay in the bucket; add a cleanup job if storage cost matters
brokerRoutes.post("/uploads", upload.array("photos", 20), async (req, res) => {
  const files = (req.files as Express.Multer.File[] | undefined) ?? []
  if (!files.length) throw new HttpError(400, "Attach JPEG, PNG, WebP or AVIF images (max 5 MB each) as 'photos'")
  const out = await Promise.all(
    files.map(async (f) => {
      const path = `${req.user!.id}/${randomUUID()}.${IMAGE_EXT[f.mimetype]}`
      const { error } = await storage().upload(path, f.buffer, { contentType: f.mimetype, cacheControl: "31536000" })
      if (error) throw new HttpError(502, `Upload failed: ${error.message}`)
      return { path, url: publicUrl(path) }
    })
  )
  res.status(201).json(out)
})

// ---- Listings ----
const ownListing = async (id: string, ownerId: string) => {
  const p = await prisma.property.findFirst({ where: { id, ownerId }, include: propertyInclude })
  if (!p) throw new HttpError(404, "Listing not found")
  return p
}

/** Validated listing fields + photo rows. Photos must live in an uploader's folder: the owner's, or an admin's when an admin edits. */
function listingData(body: unknown, ...uploaders: string[]) {
  const { images, ...data } = ListingInput.parse(body)
  if (images.some((p) => !uploaders.some((u) => p.startsWith(`${u}/`)))) throw new HttpError(400, "Photos must be uploaded through /broker/uploads")
  const plot = data.category === "PLOT"
  const fields = { ...data, ...(plot && { bhk: null, bathrooms: null, furnishing: null, floor: null, totalFloors: null }) }
  return { fields, images: images.map((path, position) => ({ path, position })) }
}

brokerRoutes.get("/listings", async (req, res) => {
  const q = Page.parse(req.query)
  const where = { ownerId: req.user!.id }
  const [total, rows] = await prisma.$transaction([
    prisma.property.count({ where }),
    prisma.property.findMany({ where, include: propertyInclude, orderBy: { createdAt: "desc" }, ...skipTake(q) }),
  ])
  res.json({ items: rows.map(property), ...page(total, q) })
})

brokerRoutes.get("/listings/:id", async (req, res) => {
  res.json(property(await ownListing(Id.parse(req.params).id, req.user!.id)))
})

brokerRoutes.post("/listings", async (req, res) => {
  const ownerId = req.user!.id
  // 409, not 403: the web app treats 401/403 as a dead session and signs the user out
  if (!req.user!.emailVerified) throw new HttpError(409, "Verify your email before posting a listing")
  const { fields, images } = listingData(req.body, ownerId)
  const p = await prisma.property.create({ data: { ...fields, ownerId, images: { create: images } }, include: propertyInclude })
  res.status(201).json(property(p))
})

/** Replace a listing's fields and photos; storage files no longer used are removed. Shared with the admin edit route. */
export async function replaceListing(old: { id: string; images: { path: string }[] }, body: unknown, ...uploaders: string[]) {
  const { fields, images } = listingData(body, ...uploaders)
  const p = await prisma.property.update({
    where: { id: old.id },
    data: { ...fields, images: { deleteMany: {}, create: images } },
    include: propertyInclude,
  })
  const kept = new Set(images.map((i) => i.path))
  await removeFiles(old.images.map((i) => i.path).filter((p) => !kept.has(p)))
  return property(p)
}

brokerRoutes.put("/listings/:id", async (req, res) => {
  const ownerId = req.user!.id
  res.json(await replaceListing(await ownListing(Id.parse(req.params).id, ownerId), req.body, ownerId))
})

// Live <-> hidden. Legacy pending/rejected rows (pre-0003) can't be toggled.
brokerRoutes.patch("/listings/:id/status", async (req, res) => {
  const { id } = Id.parse(req.params)
  const { status } = StatusToggle.parse(req.body)
  const { count } = await prisma.property.updateMany({ where: { id, ownerId: req.user!.id, status: { in: ["ACTIVE", "INACTIVE"] } }, data: { status } })
  if (!count) throw new HttpError(409, "Only live or hidden listings can be toggled")
  res.json({ id, status })
})

brokerRoutes.delete("/listings/:id", async (req, res) => {
  const old = await ownListing(Id.parse(req.params).id, req.user!.id)
  await prisma.property.delete({ where: { id: old.id } })
  await removeFiles(old.images.map((i) => i.path))
  res.status(204).end()
})

// ---- Enquiries ----
brokerRoutes.get("/inquiries", async (req, res) => {
  const q = InquiryList.parse(req.query)
  const brokerId = req.user!.id
  const where: Prisma.InquiryWhereInput = { brokerId, ...(q.unread && { isRead: false }) }
  const [total, unread, items] = await prisma.$transaction([
    prisma.inquiry.count({ where }),
    prisma.inquiry.count({ where: { brokerId, isRead: false } }),
    prisma.inquiry.findMany({ where, orderBy: { createdAt: "desc" }, include: { property: { select: { id: true, title: true } } }, ...skipTake(q) }),
  ])
  res.json({ items, unread, ...page(total, q) })
})

// Emails the broker's contact card to the guest. The only place a broker's phone/email leaves the server.
brokerRoutes.post("/inquiries/:id/share", async (req, res) => {
  const me = req.user!
  const i = await prisma.inquiry.findFirst({ where: { id: Id.parse(req.params).id, brokerId: me.id }, include: { property: { select: { title: true } } } })
  if (!i) throw new HttpError(404, "Enquiry not found")
  if (i.sharedAt) throw new HttpError(409, "Details already shared")
  await sendEmail(
    i.email,
    `${me.name}'s contact details${i.property ? ` for "${i.property.title}"` : ""}`,
    [
      `Hi ${i.name},`,
      "",
      `Thanks for your enquiry${i.property ? ` about "${i.property.title}"` : ""}. Here are my details:`,
      "",
      me.name + (me.agency ? `, ${me.agency}` : ""),
      `Phone: ${me.phone}`,
      `Email: ${me.email}`,
      "",
      "— sent via OnRent",
    ].join("\n"),
    me.email // guest's reply goes straight to the broker
  )
  const updated = await prisma.inquiry.update({ where: { id: i.id }, data: { sharedAt: new Date(), isRead: true } })
  res.json(updated)
})
