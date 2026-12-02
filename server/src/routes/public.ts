import { Router } from "express"
import type { z } from "zod"
import { prisma } from "../db.ts"
import type { Prisma } from "../generated/prisma/client.ts"
import { HttpError, inquiryLimiter, viewLimiter } from "../middleware.ts"
import { Id, InquiryInput, Search, tsQuery } from "../schemas.ts"
import { broker, page, property, propertyInclude, skipTake } from "../serialize.ts"

export const publicRoutes = Router()

const live = { status: "ACTIVE", owner: { isBlocked: false } } satisfies Prisma.PropertyWhereInput

const SORT = {
  newest: { createdAt: "desc" },
  "price-asc": { price: "asc" },
  "price-desc": { price: "desc" },
  popular: { viewCount: "desc" },
} satisfies Record<string, Prisma.PropertyOrderByWithRelationInput>

async function search(s: z.infer<typeof Search>) {
  const tsq = s.q ? tsQuery(s.q) : null
  const ids = tsq
    ? (await prisma.$queryRaw<{ id: string }[]>`SELECT id FROM "Property" WHERE status = 'ACTIVE' AND "searchVector" @@ to_tsquery('simple', ${tsq}) LIMIT 1000`).map((r) => r.id)
    : undefined
  const where: Prisma.PropertyWhereInput = {
    ...live,
    AND: [ids, s.ids.length ? s.ids : undefined].filter((x) => x !== undefined).map((x) => ({ id: { in: x } })), // FTS hits and/or shortlist
    category: s.category,
    state: s.state && { equals: s.state, mode: "insensitive" },
    city: s.city && { equals: s.city, mode: "insensitive" },
    propertyType: s.type,
    furnishing: s.furnishing,
    ownerId: s.owner,
    bhk: s.bhk === 4 ? { gte: 4 } : s.bhk,
    price: { gte: s.min, lte: s.max },
    amenities: s.amenity.length ? { hasEvery: s.amenity } : undefined,
    ...(s.bbox && { longitude: { gte: s.bbox[0], lte: s.bbox[2] }, latitude: { gte: s.bbox[1], lte: s.bbox[3] } }),
  }
  const [total, rows] = await prisma.$transaction([
    prisma.property.count({ where }),
    prisma.property.findMany({ where, include: propertyInclude, orderBy: [SORT[s.sort], { id: "asc" }], ...skipTake(s) }),
  ])
  return { items: rows.map(property), ...page(total, s) }
}

const brokerSelect = {
  id: true,
  name: true,
  agency: true,
  city: true,
  avatarPath: true,
  experienceYears: true,
  dealsClosed: true,
  createdAt: true,
  _count: { select: { listings: { where: { status: "ACTIVE" } } } },
} satisfies Prisma.ProfileSelect

const publicBroker = ({ _count, ...b }: Prisma.ProfileGetPayload<{ select: typeof brokerSelect }>) => broker({ ...b, listings: _count.listings })
const liveBroker = { role: "BROKER", isBlocked: false } satisfies Prisma.ProfileWhereInput

const topBrokers = (take: number) =>
  prisma.profile.findMany({ where: liveBroker, select: brokerSelect, orderBy: [{ dealsClosed: "desc" }, { createdAt: "asc" }], take }).then((r) => r.map(publicBroker))

const cities = () =>
  prisma.property
    .groupBy({ by: ["city", "state"], where: live, _count: { _all: true }, orderBy: { _count: { city: "desc" } }, take: 100 })
    .then((r) => r.map((c) => ({ name: c.city, state: c.state, count: c._count._all })))

// Home page in one round trip
publicRoutes.get("/home", async (_req, res) => {
  const newest = { createdAt: "desc" } as const
  const [recommended, fresh, topBuys, cityList, brokers] = await Promise.all([
    prisma.property.findMany({ where: { ...live, category: { notIn: ["RENT", "PG"] } }, include: propertyInclude, orderBy: newest, take: 12 }),
    prisma.property.findMany({ where: live, include: propertyInclude, orderBy: newest, take: 4 }),
    prisma.property.findMany({ where: { ...live, category: "SALE" }, include: propertyInclude, orderBy: { viewCount: "desc" }, take: 4 }),
    cities(),
    topBrokers(4),
  ])
  res.json({ recommended: recommended.map(property), fresh: fresh.map(property), topBuys: topBuys.map(property), cities: cityList, brokers })
})

publicRoutes.get("/properties", async (req, res) => {
  res.json(await search(Search.parse(req.query)))
})

publicRoutes.get("/properties/:id", async (req, res) => {
  const { id } = Id.parse(req.params)
  const p = await prisma.property.findFirst({ where: { id, ...live }, include: propertyInclude })
  if (!p) throw new HttpError(404, "Listing not found")
  res.json(property(p))
})

// Sent by the browser on the detail page, so server renders and link prefetches don't count as views.
// Raw so @updatedAt doesn't move on every view. ponytail: no per-visitor dedupe; add an IP/day key if counts get gamed
publicRoutes.post("/properties/:id/view", viewLimiter, async (req, res) => {
  const { id } = Id.parse(req.params)
  await prisma.$executeRaw`UPDATE "Property" SET "viewCount" = "viewCount" + 1 WHERE id = ${id} AND status = 'ACTIVE'`
  res.status(204).end()
})

publicRoutes.get("/cities", async (_req, res) => {
  res.json(await cities())
})

publicRoutes.get("/brokers", async (_req, res) => {
  res.json(await topBrokers(24))
})

publicRoutes.get("/brokers/:id", async (req, res) => {
  const { id } = Id.parse(req.params)
  const b = await prisma.profile.findFirst({ where: { id, ...liveBroker }, select: brokerSelect })
  if (!b) throw new HttpError(404, "Broker not found")
  const listings = await search(Search.parse({ owner: id, pageSize: 50 }))
  res.json({ ...publicBroker(b), listings: listings.items })
})

// Guest enquiry, no login. The broker comes from the listing, never from the client, when a propertyId is given.
publicRoutes.post("/inquiries", inquiryLimiter, async (req, res) => {
  const { propertyId, brokerId, ...guest } = InquiryInput.parse(req.body)
  let to = brokerId
  if (propertyId) {
    const p = await prisma.property.findFirst({ where: { id: propertyId, ...live }, select: { ownerId: true } })
    if (!p) throw new HttpError(404, "Listing not found")
    to = p.ownerId
  } else if (!(await prisma.profile.findFirst({ where: { id: brokerId, ...liveBroker }, select: { id: true } }))) {
    throw new HttpError(404, "Broker not found")
  }
  const i = await prisma.inquiry.create({ data: { ...guest, brokerId: to!, propertyId: propertyId ?? null }, select: { id: true } })
  res.status(201).json(i)
})
