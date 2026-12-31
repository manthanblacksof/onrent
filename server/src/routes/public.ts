import { type RequestHandler, Router } from "express"
import type { z } from "zod"
import { prisma } from "../db.ts"
import type { Prisma } from "../generated/prisma/client.ts"
import { sendEmail } from "../email.ts"
import { HttpError, inquiryLimiter, reviewLimiter, viewLimiter } from "../middleware.ts"
import { Id, InquiryInput, latestPerBroker, ReviewInput, Search, tsQuery } from "../schemas.ts"
import { broker, page, property, propertyInclude, skipTake } from "../serialize.ts"

export const publicRoutes = Router()

// Public reads may be cached briefly by browsers and the CDN (home "near you", favorites). Per route on purpose: this router is
// mounted at /api ahead of /api/broker and /api/admin, so a router-wide header would leak onto private responses.
const cacheable: RequestHandler = (_req, res, next) => {
  res.set("Cache-Control", "public, max-age=30, s-maxage=60, stale-while-revalidate=600")
  next()
}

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
  let where: Prisma.PropertyWhereInput = {
    ...live,
    AND: [ids, s.ids.length ? s.ids : undefined].filter((x) => x !== undefined).map((x) => ({ id: { in: x } })), // FTS hits and/or shortlist
    category: s.category,
    state: s.state && { equals: s.state, mode: "insensitive" },
    city: s.city && { equals: s.city, mode: "insensitive" },
    propertyType: s.type,
    furnishing: s.furnishing,
    owner: { ...live.owner, accountType: s.postedBy },
    ownerId: s.owner,
    bhk: s.bhk === 4 ? { gte: 4 } : s.bhk,
    price: { gte: s.min, lte: s.max },
    amenities: s.amenity.length ? { hasEvery: s.amenity } : undefined,
    ...(s.bbox && { longitude: { gte: s.bbox[0], lte: s.bbox[2] }, latitude: { gte: s.bbox[1], lte: s.bbox[3] } }),
  }
  if (s.perBroker) {
    // ponytail: looks at the 1000 newest matches; use a SQL window function if one area outgrows that
    const newest = await prisma.property.findMany({ where, select: { id: true, ownerId: true }, orderBy: [SORT.newest, { id: "asc" }], take: 1000 })
    where = { ...live, id: { in: latestPerBroker(newest, s.perBroker) } }
  }
  // in parallel, not a transaction: that runs them one by one, and a total that is off by one for a moment is harmless
  const [total, rows] = await Promise.all([
    prisma.property.count({ where }),
    prisma.property.findMany({ where, include: propertyInclude, orderBy: [SORT[s.sort], { id: "asc" }], ...skipTake(s) }),
  ])
  return { items: rows.map(property), ...page(total, s) }
}

const brokerSelect = {
  id: true,
  name: true,
  accountType: true,
  agency: true,
  city: true,
  avatarPath: true,
  emailVerified: true,
  experienceYears: true,
  createdAt: true,
  _count: { select: { listings: { where: { status: "ACTIVE" } } } },
} satisfies Prisma.ProfileSelect

const publicBroker = ({ _count, ...b }: Prisma.ProfileGetPayload<{ select: typeof brokerSelect }>) => broker({ ...b, listings: _count.listings })
// Anyone who can list (owners, brokers, admins): their profiles, reviews and enquiries work the same
const liveBroker = { isBlocked: false } satisfies Prisma.ProfileWhereInput

// Average star rating + review count per broker, merged onto public broker cards.
async function withRatings<T extends { id: string }>(brokers: T[]) {
  const r = await prisma.brokerReview.groupBy({ by: ["brokerId"], where: { brokerId: { in: brokers.map((b) => b.id) } }, _avg: { rating: true }, _count: { _all: true } })
  const by = new Map(r.map((x) => [x.brokerId, x]))
  return brokers.map((b) => ({ ...b, rating: by.get(b.id)?._avg.rating ?? null, reviewCount: by.get(b.id)?._count._all ?? 0 }))
}

const topBrokers = (take: number) =>
  prisma.profile
    .findMany({ where: { ...liveBroker, role: "BROKER", accountType: "BROKER" }, select: brokerSelect, orderBy: [{ listings: { _count: "desc" } }, { createdAt: "asc" }], take })
    .then((r) => withRatings(r.map(publicBroker)))

const cities = () =>
  prisma.property
    .groupBy({ by: ["city", "state"], where: live, _count: { _all: true }, orderBy: { _count: { city: "desc" } }, take: 100 })
    .then((r) => r.map((c) => ({ name: c.city, state: c.state, count: c._count._all })))

// Home page in one round trip
publicRoutes.get("/home", cacheable, async (_req, res) => {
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

publicRoutes.get("/properties", cacheable, async (req, res) => {
  res.json(await search(Search.parse(req.query)))
})

publicRoutes.get("/properties/:id", cacheable, async (req, res) => {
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

publicRoutes.get("/cities", cacheable, async (_req, res) => {
  res.json(await cities())
})

publicRoutes.get("/brokers", cacheable, async (_req, res) => {
  res.json(await topBrokers(24))
})

publicRoutes.get("/brokers/:id", cacheable, async (req, res) => {
  const { id } = Id.parse(req.params)
  const b = await prisma.profile.findFirst({ where: { id, ...liveBroker }, select: brokerSelect })
  if (!b) throw new HttpError(404, "Profile not found")
  const [[pb], listings, byCategory, reviews] = await Promise.all([
    withRatings([publicBroker(b)]),
    search(Search.parse({ owner: id, pageSize: 50 })),
    prisma.property.groupBy({ by: ["category"], where: { ...live, ownerId: id }, _count: { _all: true } }),
    prisma.brokerReview.findMany({ where: { brokerId: id }, orderBy: { createdAt: "desc" }, take: 20, select: { id: true, name: true, rating: true, comment: true, createdAt: true } }),
  ])
  res.json({ ...pb, byCategory: Object.fromEntries(byCategory.map((c) => [c.category, c._count._all])), listings: listings.items, reviews })
})

// Guest star review, no login. ponytail: one rate limit, no dedupe per visitor; add verified-enquiry reviews if spam shows up
publicRoutes.post("/brokers/:id/reviews", reviewLimiter, async (req, res) => {
  const { id } = Id.parse(req.params)
  const data = ReviewInput.parse(req.body)
  if (!(await prisma.profile.findFirst({ where: { id, ...liveBroker }, select: { id: true } }))) throw new HttpError(404, "Profile not found")
  res.status(201).json(await prisma.brokerReview.create({ data: { ...data, brokerId: id }, select: { id: true } }))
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
    throw new HttpError(404, "Profile not found")
  }
  const i = await prisma.inquiry.create({
    data: { ...guest, brokerId: to!, propertyId: propertyId ?? null },
    select: { id: true, broker: { select: { name: true, email: true } }, property: { select: { title: true } } },
  })
  res.status(201).json({ id: i.id })
  void notifyEnquiry({ ...guest, broker: i.broker, title: i.property?.title })
})

// Emails after the response: the enquiry is saved either way, so a mail failure is logged, never shown to the guest.
// The broker's email stays private: the guest's copy names the broker only; the broker's copy replies to the guest.
async function notifyEnquiry(e: { name: string; phone: string; email: string; message?: string; broker: { name: string; email: string }; title?: string }) {
  const about = e.title ? `"${e.title}"` : "your profile"
  const mails = [
    sendEmail(
      e.broker.email,
      `New enquiry from ${e.name} about ${about}`,
      [
        `Hi ${e.broker.name.split(" ")[0]},`,
        "",
        `${e.name} enquired about ${about} on OnRent.`,
        "",
        `Phone: ${e.phone}`,
        `Email: ${e.email}`,
        ...(e.message ? ["", "Message:", e.message] : []),
        "",
        "Reply to this email to answer them, or open your OnRent dashboard.",
      ].join("\n"),
      e.email
    ),
    sendEmail(
      e.email,
      `Your enquiry was sent to ${e.broker.name}`,
      [
        `Hi ${e.name.split(" ")[0]},`,
        "",
        `Your enquiry about ${about} reached ${e.broker.name}. They'll call you on ${e.phone} or email you their contact details shortly.`,
        "",
        "— OnRent",
      ].join("\n")
    ),
  ]
  for (const r of await Promise.allSettled(mails)) if (r.status === "rejected") console.error("enquiry email", r.reason?.message ?? r.reason)
}
