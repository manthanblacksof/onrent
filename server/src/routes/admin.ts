import { Router } from "express"
import { prisma } from "../db.ts"
import type { Prisma } from "../generated/prisma/client.ts"
import { auth, HttpError, requireRole } from "../middleware.ts"
import { AdminListings, AdminUsers, Block, Id, Review } from "../schemas.ts"
import { page, property, propertyInclude, skipTake } from "../serialize.ts"

export const adminRoutes = Router()
adminRoutes.use(auth, requireRole("ADMIN"))

// Review queue (defaults to PENDING, oldest first so nothing waits forever)
adminRoutes.get("/listings", async (req, res) => {
  const q = AdminListings.parse(req.query)
  const where = { status: q.status }
  const [total, rows] = await prisma.$transaction([
    prisma.property.count({ where }),
    prisma.property.findMany({
      where,
      include: { ...propertyInclude, owner: { select: { id: true, name: true, agency: true, city: true, avatarPath: true, email: true, phone: true } } },
      orderBy: { updatedAt: "asc" },
      ...skipTake(q),
    }),
  ])
  res.json({ items: rows.map(property), ...page(total, q) })
})

adminRoutes.patch("/listings/:id", async (req, res) => {
  const { id } = Id.parse(req.params)
  const { status, reason } = Review.parse(req.body)
  const p = await prisma.property.update({ where: { id }, data: { status, rejectionReason: status === "REJECTED" ? reason : null }, select: { id: true, status: true, rejectionReason: true } })
  res.json(p)
})

adminRoutes.get("/users", async (req, res) => {
  const q = AdminUsers.parse(req.query)
  const where: Prisma.ProfileWhereInput = q.q
    ? { OR: [{ name: { contains: q.q, mode: "insensitive" } }, { email: { contains: q.q, mode: "insensitive" } }] }
    : {}
  const [total, items] = await prisma.$transaction([
    prisma.profile.count({ where }),
    prisma.profile.findMany({ where, orderBy: { createdAt: "desc" }, include: { _count: { select: { listings: true, inquiries: true } } }, ...skipTake(q) }),
  ])
  res.json({ items, ...page(total, q) })
})

// Blocking hides the user's listings from every public query (see `live` in routes/public.ts) and rejects their tokens.
adminRoutes.patch("/users/:id", async (req, res) => {
  const { id } = Id.parse(req.params)
  const { isBlocked } = Block.parse(req.body)
  const target = await prisma.profile.findUnique({ where: { id }, select: { role: true } })
  if (!target) throw new HttpError(404, "User not found")
  if (target.role === "ADMIN") throw new HttpError(400, "Admins can't be blocked")
  res.json(await prisma.profile.update({ where: { id }, data: { isBlocked }, select: { id: true, isBlocked: true } }))
})
