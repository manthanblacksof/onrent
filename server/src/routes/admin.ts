import { Router } from "express"
import { prisma } from "../db.ts"
import type { Prisma } from "../generated/prisma/client.ts"
import { auth, HttpError, requireRole } from "../middleware.ts"
import { AdminListings, AdminUsers, AdminUserUpdate, Id, Page } from "../schemas.ts"
import { page, property, propertyInclude, skipTake } from "../serialize.ts"
import { replaceListing } from "./broker.ts"

export const adminRoutes = Router()
adminRoutes.use(auth, requireRole("ADMIN"))

// Dashboard totals: every listing (any status) and its split by category.
adminRoutes.get("/stats", async (_req, res) => {
  const [byCategory, byType, inquiries] = await Promise.all([
    prisma.property.groupBy({ by: ["category"], _count: { _all: true } }),
    prisma.profile.groupBy({ by: ["accountType"], where: { role: "BROKER" }, _count: { _all: true } }), // admins aren't counted
    prisma.inquiry.count(),
  ])
  const counts = Object.fromEntries(byCategory.map((c) => [c.category, c._count._all]))
  const people = Object.fromEntries(byType.map((t) => [t.accountType, t._count._all]))
  res.json({ listings: byCategory.reduce((n, c) => n + c._count._all, 0), byCategory: counts, owners: people.OWNER ?? 0, brokers: people.BROKER ?? 0, inquiries })
})

// Every customer enquiry, newest first, with the broker it went to.
adminRoutes.get("/inquiries", async (req, res) => {
  const q = Page.parse(req.query)
  const [total, items] = await prisma.$transaction([
    prisma.inquiry.count(),
    prisma.inquiry.findMany({
      orderBy: { createdAt: "desc" },
      include: { property: { select: { id: true, title: true } }, broker: { select: { id: true, name: true, accountType: true } } },
      ...skipTake(q),
    }),
  ])
  res.json({ items, ...page(total, q) })
})

// Every listing, any status, newest first; ?q matches title, locality or city.
adminRoutes.get("/listings", async (req, res) => {
  const q = AdminListings.parse(req.query)
  const where: Prisma.PropertyWhereInput = q.q
    ? { OR: ["title", "locality", "city"].map((f) => ({ [f]: { contains: q.q, mode: "insensitive" } })) }
    : {}
  const [total, rows] = await prisma.$transaction([
    prisma.property.count({ where }),
    prisma.property.findMany({ where, include: propertyInclude, orderBy: { createdAt: "desc" }, ...skipTake(q) }),
  ])
  res.json({ items: rows.map(property), ...page(total, q) })
})

const anyListing = async (id: string) => {
  const p = await prisma.property.findUnique({ where: { id }, include: propertyInclude })
  if (!p) throw new HttpError(404, "Listing not found")
  return p
}

adminRoutes.get("/listings/:id", async (req, res) => {
  res.json(property(await anyListing(Id.parse(req.params).id)))
})

// Admin edits keep the owner; photos may be the owner's or ones the admin just uploaded.
adminRoutes.put("/listings/:id", async (req, res) => {
  const old = await anyListing(Id.parse(req.params).id)
  res.json(await replaceListing(old, req.body, old.ownerId, req.user!.id))
})

// ?type=OWNER|BROKER leaves admins out, so its total matches the count in /stats.
adminRoutes.get("/users", async (req, res) => {
  const q = AdminUsers.parse(req.query)
  const where: Prisma.ProfileWhereInput = {
    ...(q.type && { accountType: q.type, role: "BROKER" }),
    ...(q.q && { OR: [{ name: { contains: q.q, mode: "insensitive" } }, { email: { contains: q.q, mode: "insensitive" } }] }),
  }
  const [total, items] = await prisma.$transaction([
    prisma.profile.count({ where }),
    prisma.profile.findMany({ where, orderBy: { createdAt: "desc" }, include: { _count: { select: { listings: true, inquiries: true } } }, ...skipTake(q) }),
  ])
  res.json({ items, ...page(total, q) })
})

// Blocking hides the user's listings from every public query (see `live` in routes/public.ts) and rejects their tokens.
// emailVerified: approve a broker by hand (e.g. after a call); same flag as the emailed code, so they can post listings.
adminRoutes.patch("/users/:id", async (req, res) => {
  const { id } = Id.parse(req.params)
  const data = AdminUserUpdate.parse(req.body)
  const target = await prisma.profile.findUnique({ where: { id }, select: { role: true } })
  if (!target) throw new HttpError(404, "User not found")
  if (target.role === "ADMIN") throw new HttpError(400, "Admins can't be changed here")
  res.json(await prisma.profile.update({ where: { id }, data, select: { id: true, isBlocked: true, emailVerified: true } }))
})
