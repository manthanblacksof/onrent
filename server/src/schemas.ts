import { z } from "zod"
import { AccountType, Category, Furnishing, ListingStatus, Possession, PropertyType } from "./generated/prisma/enums.ts"

// Keep in sync with AMENITIES in src/lib/mock-data.ts (frontend)
export const MIN_PHOTOS = 4 // keep in sync with MIN_PHOTOS in src/components/broker/listing-form.tsx

export const AMENITIES = ["Parking", "Lift", "Power Backup", "Gym", "Swimming Pool", "Security", "Club House", "Park", "Wi-Fi", "Gas Pipeline"] as const

const str = (max: number) => z.string().trim().min(1).max(max)
const int = (min: number, max: number) => z.coerce.number().int().min(min).max(max)
const phone = z.string().trim().regex(/^\+?[0-9 -]{8,20}$/, "Invalid phone number")
const many = <T extends z.ZodType>(t: T) => z.preprocess((v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]), z.array(t))
const empty = (v: unknown) => (v === "" ? undefined : v) // blank form fields and query params mean "not set"
const opt = <T extends z.ZodType>(t: T) => z.preprocess(empty, t.optional())

export const Id = z.object({ id: z.string().min(1).max(50) })
export const Page = z.object({ page: opt(int(1, 10_000)).default(1), pageSize: opt(int(1, 50)).default(12) })

// accountType: the signup form makes people choose; the default covers API clients that predate the field
export const Signup = z.object({ accountType: z.enum(AccountType).default("BROKER"), name: str(80), phone, email: z.email().max(254), password: z.string().min(8).max(72) })
export const Login = z.object({ email: z.email(), password: z.string().min(1).max(72) })
export const Refresh = z.object({ refresh_token: z.string().min(1) })
const newPassword = z.string().min(8).max(72)
/** Anyone can read a mailinator.com inbox (the demo brokers use it), so an emailed code proves nothing: no password reset. */
export const canResetByEmail = (email: string) => !/[@.]mailinator\.com$/i.test(email.trim())
export const ForgotPassword = z.object({ email: z.email().max(254) })
// 8 digits, not 6: anyone can ask for a reset code and guess, a verify code needs a signed-in user
export const ResetPassword = z.object({ email: z.email().max(254), code: z.string().trim().regex(/^[0-9]{8}$/, "Enter the 8-digit code"), password: newPassword })
export const ChangePassword = z.object({ current: z.string().min(1).max(72), password: newPassword })
export const VerifyCode = z.object({ code: z.string().trim().regex(/^[0-9]{6}$/, "Enter the 6-digit code") })

export const ProfileUpdate = z
  .object({
    accountType: z.enum(AccountType),
    name: str(80),
    phone,
    agency: str(80).nullable(),
    city: str(60).nullable(),
    avatarPath: z.string().max(200).nullable(),
    experienceYears: int(0, 80),
  })
  .partial()

/** Owners have no agency or experience: clear both, whether they just switched or sent the fields anyway. */
export const profileChanges = (current: AccountType, data: z.infer<typeof ProfileUpdate>) =>
  (data.accountType ?? current) === "OWNER" ? { ...data, agency: null, experienceYears: 0 } : data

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
  postedBy: opt(z.enum(AccountType)),
  owner: opt(z.uuid()),
  perBroker: opt(int(1, 20)), // keep only each broker's latest N matches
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
    images: z.array(z.string().max(200)).min(MIN_PHOTOS, `Add at least ${MIN_PHOTOS} photos`).max(20), // storage paths from POST /broker/uploads, first = cover
  })
  .refine((v) => v.floor == null || v.totalFloors == null || v.floor <= v.totalFloors, { path: ["floor"], message: "Floor is above total floors" })

export const StatusToggle = z.object({ status: z.enum([ListingStatus.ACTIVE, ListingStatus.INACTIVE]) })
export const InquiryList = Page.extend({ unread: opt(z.enum(["true", "false"])).transform((v) => v === "true") })

export const ReviewInput = z.object({ name: str(80), rating: int(1, 5), comment: opt(z.string().trim().max(1000)) })
export const AdminListings = Page.extend({ q: opt(z.string().trim().max(100)) })
export const AdminUsers = Page.extend({ q: opt(z.string().trim().max(100)), type: opt(z.enum(AccountType)) })
export const AdminUserUpdate = z
  .object({ isBlocked: z.boolean(), emailVerified: z.boolean() })
  .partial()
  .refine((v) => Object.values(v).some((x) => x !== undefined), "Nothing to change")

// Words that say nothing about the listing itself: "property in baner" must search for "baner" only.
const FILLER = new Set("a an the in at on of for to and with near nearby around me my location area locality property properties listing listings sale rent rental buy".split(" "))

// Prefix match on every other word ("band" finds Bandra) against the generated tsvector.
// ponytail: FTS ids capped at 1000 then filtered by Prisma; move the whole search to one raw query if results outgrow it
export function tsQuery(q: string) {
  const words = q.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.filter((w) => !FILLER.has(w)).slice(0, 8)
  return words?.length ? words.map((w) => `${w}:*`).join(" & ") : null
}

/** Ids of the first n rows of each broker; pass rows newest first. */
export function latestPerBroker(rows: { id: string; ownerId: string }[], n: number) {
  const count = new Map<string, number>()
  return rows
    .filter((r) => {
      const c = (count.get(r.ownerId) ?? 0) + 1
      count.set(r.ownerId, c)
      return c <= n
    })
    .map((r) => r.id)
}
