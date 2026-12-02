import { z } from "zod"
import { Category, Furnishing, ListingStatus, Possession, PropertyType } from "./generated/prisma/enums.ts"

// Keep in sync with AMENITIES in src/lib/mock-data.ts (frontend)
export const AMENITIES = ["Parking", "Lift", "Power Backup", "Gym", "Swimming Pool", "Security", "Club House", "Park", "Wi-Fi", "Gas Pipeline"] as const

const str = (max: number) => z.string().trim().min(1).max(max)
const int = (min: number, max: number) => z.coerce.number().int().min(min).max(max)
const phone = z.string().trim().regex(/^\+?[0-9 -]{8,20}$/, "Invalid phone number")
const many = <T extends z.ZodType>(t: T) => z.preprocess((v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]), z.array(t))
const empty = (v: unknown) => (v === "" ? undefined : v) // blank form fields and query params mean "not set"
const opt = <T extends z.ZodType>(t: T) => z.preprocess(empty, t.optional())

export const Id = z.object({ id: z.string().min(1).max(50) })
export const Page = z.object({ page: opt(int(1, 10_000)).default(1), pageSize: opt(int(1, 50)).default(12) })

export const Signup = z.object({ name: str(80), phone, email: z.email().max(254), password: z.string().min(8).max(72) })
export const Login = z.object({ email: z.email(), password: z.string().min(1).max(72) })
export const Refresh = z.object({ refresh_token: z.string().min(1) })

export const ProfileUpdate = z
  .object({
    name: str(80),
    phone,
    agency: str(80).nullable(),
    city: str(60).nullable(),
    avatarPath: z.string().max(200).nullable(),
    experienceYears: int(0, 80),
    dealsClosed: int(0, 100_000),
  })
  .partial()

export const Search = Page.extend({
  q: opt(z.string().trim().max(100)),
  category: opt(z.enum(Category)),
  state: opt(str(60)),
  city: opt(str(60)),
  type: opt(z.enum(PropertyType)),
  bhk: opt(int(1, 4)), // 4 = 4+
  furnishing: opt(z.enum(Furnishing)),
  min: opt(z.coerce.number().min(0)),
  max: opt(z.coerce.number().min(0)),
  amenity: many(z.enum(AMENITIES)),
  owner: opt(z.uuid()),
  ids: z.preprocess((v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]), z.array(z.string().max(50)).max(100)), // shortlist
  // map view: minLng,minLat,maxLng,maxLat
  bbox: opt(
    z
      .string()
      .transform((s) => s.split(",").map(Number))
      .pipe(z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90), z.number().min(-180).max(180), z.number().min(-90).max(90)]))
  ),
  sort: opt(z.enum(["newest", "price-asc", "price-desc", "popular"])).default("newest"),
})

export const InquiryInput = z
  .object({
    propertyId: opt(z.string().max(50)),
    brokerId: opt(z.uuid()),
    name: str(80),
    phone,
    email: z.email().max(254),
    message: opt(z.string().trim().max(2000)),
  })
  .refine((v) => v.propertyId || v.brokerId, "propertyId or brokerId is required")

export const ListingInput = z
  .object({
    title: str(80),
    description: str(5000),
    category: z.enum(Category),
    propertyType: z.enum(PropertyType),
    price: z.coerce.number().int().min(1).max(1e13),
    areaSqft: int(1, 10_000_000),
    bhk: opt(int(0, 20)),
    bathrooms: opt(int(0, 20)),
    furnishing: opt(z.enum(Furnishing)),
    floor: opt(int(-5, 200)),
    totalFloors: opt(int(1, 200)),
    possession: z.enum(Possession).default("READY_TO_MOVE"),
    possessionDate: opt(z.coerce.date()),
    state: str(60),
    city: str(60),
    locality: str(80),
    address: str(200),
    latitude: z.coerce.number().min(-90).max(90),
    longitude: z.coerce.number().min(-180).max(180),
    amenities: many(z.enum(AMENITIES)).transform((a) => [...new Set(a)]),
    images: z.array(z.string().max(200)).min(1, "Add at least one photo").max(20), // storage paths from POST /broker/uploads, first = cover
  })
  .refine((v) => v.floor == null || v.totalFloors == null || v.floor <= v.totalFloors, { path: ["floor"], message: "Floor is above total floors" })

export const StatusToggle = z.object({ status: z.enum([ListingStatus.ACTIVE, ListingStatus.INACTIVE]) })
export const MarkRead = z.object({ ids: z.array(z.string().max(50)).min(1).max(100) })
export const InquiryList = Page.extend({ unread: opt(z.enum(["true", "false"])).transform((v) => v === "true") })

export const Review = z
  .object({ status: z.enum([ListingStatus.ACTIVE, ListingStatus.REJECTED]), reason: opt(str(500)) })
  .refine((v) => v.status !== "REJECTED" || v.reason, { path: ["reason"], message: "Give a reason when rejecting" })
export const AdminListings = Page.extend({ status: opt(z.enum(ListingStatus)).default("PENDING") })
export const AdminUsers = Page.extend({ q: opt(z.string().trim().max(100)) })
export const Block = z.object({ isBlocked: z.boolean() })

// Prefix match on every word ("band" finds Bandra) against the generated tsvector.
// ponytail: FTS ids capped at 1000 then filtered by Prisma; move the whole search to one raw query if results outgrow it
export function tsQuery(q: string) {
  const words = q.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.slice(0, 8)
  return words ? words.map((w) => `${w}:*`).join(" & ") : null
}
