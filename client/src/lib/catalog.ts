// Labels, constants and API response shapes. Enum values mirror server/prisma/schema.prisma.

export const CATEGORIES = [
  { value: "SALE", label: "Buy" },
  { value: "RENT", label: "Rent" },
  { value: "COMMERCIAL", label: "Commercial" },
  { value: "PLOT", label: "Plots" },
  { value: "PG", label: "PG / Co-living" },
] as const

export const PROPERTY_TYPES = [
  { value: "APARTMENT", label: "Apartment" },
  { value: "INDEPENDENT_HOUSE", label: "Independent House" },
  { value: "VILLA", label: "Villa" },
  { value: "BUILDER_FLOOR", label: "Builder Floor" },
  { value: "OFFICE", label: "Office" },
  { value: "SHOP", label: "Shop" },
  { value: "WAREHOUSE", label: "Warehouse" },
  { value: "PLOT", label: "Plot" },
  { value: "PG", label: "PG" },
] as const

export const FURNISHING = [
  { value: "FURNISHED", label: "Furnished" },
  { value: "SEMI_FURNISHED", label: "Semi-furnished" },
  { value: "UNFURNISHED", label: "Unfurnished" },
] as const

// Keep in sync with AMENITIES in server/src/schemas.ts
export const AMENITIES = ["Parking", "Lift", "Power Backup", "Gym", "Swimming Pool", "Security", "Club House", "Park", "Wi-Fi", "Gas Pipeline"]

// Cover photos for the "Explore by city" tiles; any other city gets the fallback.
const CITY_IMAGES: Record<string, string> = {
  Mumbai: "1570129477492-45c003edd2be",
  Bengaluru: "1600596542815-ffad4c1539a9",
  "Delhi NCR": "1564013799919-ab600027ffc6",
  Pune: "1512917774080-9991f1c4c750",
  Hyderabad: "1613490493576-7fde63acd811",
  Chennai: "1580587771525-78b9dba3b914",
}
export const cityImage = (city: string) => CITY_IMAGES[city] ?? "1512917774080-9991f1c4c750"

export const img = (id: string, w = 800) => `https://images.unsplash.com/photo-${id}?w=${w}&q=70&auto=format&fit=crop`

export type Category = (typeof CATEGORIES)[number]["value"]
export type PropertyType = (typeof PROPERTY_TYPES)[number]["value"]
export type Furnishing = (typeof FURNISHING)[number]["value"]
export type ListingStatus = "PENDING" | "ACTIVE" | "INACTIVE" | "REJECTED"

const label = <T extends { value: string; label: string }>(list: readonly T[], v: string) => list.find((x) => x.value === v)?.label ?? v
export const categoryLabel = (c: string) => label(CATEGORIES, c)
export const typeLabel = (t: string) => label(PROPERTY_TYPES, t)
export const furnishingLabel = (f: string) => label(FURNISHING, f)
export const isMonthly = (c: string) => c === "RENT" || c === "PG"
export const initials = (name: string) => name.split(" ").map((w) => w[0]).join("").slice(0, 2)

export type City = { name: string; state: string; count: number }

export type AccountType = "OWNER" | "BROKER"
export const ACCOUNT_TYPES: { value: AccountType; label: string; hint: string }[] = [
  { value: "OWNER", label: "Owner", hint: "Listing my own property" },
  { value: "BROKER", label: "Broker", hint: "Listing for clients" },
]
export const accountLabel = (t: AccountType) => (t === "OWNER" ? "Owner" : "Broker")
/** Signed-in areas and the admin user list, where admins are told apart too. */
export const userLabel = (u: { role: "BROKER" | "ADMIN"; accountType: AccountType }) => (u.role === "ADMIN" ? "Admin" : accountLabel(u.accountType))

/** Whoever posted a listing: a property owner or a broker, see accountType. */
export type Owner = { id: string; name: string; accountType: AccountType; agency: string | null; city: string | null; avatarUrl: string | null; emailVerified: boolean }

export type Property = {
  id: string
  ownerId: string
  title: string
  description: string
  category: Category
  propertyType: PropertyType
  status: ListingStatus
  rejectionReason: string | null
  price: number
  areaSqft: number
  bhk: number | null
  bathrooms: number | null
  furnishing: Furnishing | null
  floor: number | null
  totalFloors: number | null
  possession: "READY_TO_MOVE" | "UNDER_CONSTRUCTION"
  possessionDate: string | null
  state: string
  city: string
  locality: string
  address: string
  latitude: number
  longitude: number
  amenities: string[]
  images: { path: string; url: string }[]
  viewCount: number
  inquiryCount: number
  createdAt: string
  owner: Owner
}

export type Broker = Owner & { experienceYears: number; listings: number; rating: number | null; reviewCount: number }
export type Me = Owner & { email: string; phone: string; role: "BROKER" | "ADMIN"; experienceYears: number }
export type Review = { id: string; name: string; rating: number; comment: string | null; createdAt: string }
/** Listing count per category, e.g. { SALE: 4, PG: 1 }; missing = 0 */
export type CategoryCounts = Partial<Record<Category, number>>

export type Inquiry = {
  id: string
  propertyId: string | null
  property: { id: string; title: string } | null
  name: string
  phone: string
  email: string
  message: string | null
  isRead: boolean
  sharedAt: string | null
  createdAt: string
}

export type Paged<T> = { items: T[]; total: number; page: number; pages: number }
export type Session = { access_token: string; refresh_token: string; expires_at?: number }
