// End-to-end test + seed. Drives the real HTTP API (start it first: npm run dev), asserts every step, and leaves
// realistic data behind so the site isn't empty. Run once on an empty DB: npm run seed
import assert from "node:assert/strict"
import { prisma, supabase } from "../src/db.ts"
import { STATE_OF } from "./states.ts"

const API = process.env.API_URL ?? "http://localhost:4000/api"
const PASSWORD = "OnRent#2026"
const ADMIN_EMAIL = "onrent-admin@mailinator.com"

let passed = 0
const ok = (msg: string) => (passed++, console.log(`  ✓ ${msg}`))
const step = (msg: string) => console.log(`\n▶ ${msg}`)

type Opts = { token?: string; json?: unknown; form?: FormData; expect?: number }
async function call<T = any>(method: string, path: string, { token, json, form, expect = 200 }: Opts = {}): Promise<T> {
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = `Bearer ${token}`
  if (json !== undefined) headers["Content-Type"] = "application/json"
  const res = await fetch(API + path, { method, headers, body: form ?? (json !== undefined ? JSON.stringify(json) : undefined) })
  const body = res.status === 204 ? undefined : await res.json().catch(() => undefined)
  if (res.status !== expect) throw new Error(`${method} ${path} → ${res.status} (expected ${expect}): ${JSON.stringify(body)}`)
  return body as T
}
const get = <T = any>(path: string, o?: Opts) => call<T>("GET", path, o)

// ---------- seed data ----------
const photo = (id: string) => `https://images.unsplash.com/photo-${id}?w=1200&q=70&auto=format&fit=crop`
const IMG = {
  flat1: "1502672260266-1c1ef2d93688", flat2: "1522708323590-d24dbb6b0267", flat3: "1560448204-e02f11c3d0e2",
  flat4: "1493809842364-78817add7ffb", flat5: "1484154218962-a197022b5858", flat6: "1605276374104-dee2a0ed3cd6",
  villa1: "1600585154340-be6161a56a0c", villa2: "1600596542815-ffad4c1539a9", villa3: "1613977257363-707ba9348227",
  house1: "1570129477492-45c003edd2be", house2: "1564013799919-ab600027ffc6", house3: "1512917774080-9991f1c4c750",
  house4: "1613490493576-7fde63acd811", house5: "1580587771525-78b9dba3b914", lake: "1600607687939-ce8a6c25118c",
  office1: "1497366216548-37526070297c", office2: "1486406146926-c627a92ad1ab", plot: "1500382017468-9049fed747ef",
  pg: "1555854877-bab0e564b8d5",
}
const AVATARS = ["1507003211169-0a1dd7228f2d", "1494790108377-be9c29b29330", "1500648767791-00dcc994a43e", "1438761681033-6461ffad8d80"]

const BROKERS = [
  { name: "Rahul Mehta", email: "onrent-rahul.mehta@mailinator.com", phone: "+91 98200 12345", agency: "Mehta Realty", city: "Mumbai", experienceYears: 12, dealsClosed: 320 },
  { name: "Priya Desai", email: "onrent-priya.desai@mailinator.com", phone: "+91 98450 33221", agency: "NestKey Homes", city: "Bengaluru", experienceYears: 8, dealsClosed: 210 },
  { name: "Arjun Reddy", email: "onrent-arjun.reddy@mailinator.com", phone: "+91 99490 77810", agency: "Deccan Homes", city: "Hyderabad", experienceYears: 10, dealsClosed: 185 },
  { name: "Sana Kulkarni", email: "onrent-sana.kulkarni@mailinator.com", phone: "+91 97300 45512", agency: "Pune Spaces", city: "Pune", experienceYears: 6, dealsClosed: 150 },
]

type L = Record<string, any> & { by: number; photos: string[]; outcome?: "reject" | "pending" | "hide" }
const LISTINGS: L[] = [
  // Mumbai (Rahul)
  { by: 0, title: "3 BHK Sea-facing Apartment", category: "SALE", propertyType: "APARTMENT", price: 42500000, areaSqft: 1450, bhk: 3, bathrooms: 3, furnishing: "SEMI_FURNISHED", floor: 14, totalFloors: 22, city: "Mumbai", locality: "Bandra West", address: "Carter Road", latitude: 19.0656, longitude: 72.8226, amenities: ["Parking", "Lift", "Gym", "Security", "Power Backup"], photos: [IMG.flat1, IMG.flat2, IMG.flat3], description: "Bright corner apartment with an uninterrupted sea view, modular kitchen and two balconies." },
  { by: 0, title: "2 BHK Furnished Flat in Powai", category: "RENT", propertyType: "APARTMENT", price: 65000, areaSqft: 950, bhk: 2, bathrooms: 2, furnishing: "FURNISHED", floor: 7, totalFloors: 18, city: "Mumbai", locality: "Powai", address: "Hiranandani Gardens", latitude: 19.1176, longitude: 72.906, amenities: ["Parking", "Lift", "Swimming Pool", "Gym", "Security"], photos: [IMG.flat4, IMG.flat5], description: "Lake-side township flat, fully furnished, close to IIT Bombay and the business district." },
  { by: 0, title: "Retail Shop on High Street", category: "COMMERCIAL", propertyType: "SHOP", price: 18500000, areaSqft: 600, bathrooms: 1, floor: 0, totalFloors: 4, city: "Mumbai", locality: "Andheri West", address: "Lokhandwala Market", latitude: 19.1364, longitude: 72.8296, amenities: ["Power Backup", "Security"], photos: [IMG.office2], description: "Ground-floor shop with 20 ft frontage in one of Andheri's busiest shopping streets." },
  { by: 0, title: "Grade-A Office in Lower Parel", category: "COMMERCIAL", propertyType: "OFFICE", price: 350000, areaSqft: 3200, bathrooms: 4, furnishing: "FURNISHED", floor: 11, totalFloors: 25, city: "Mumbai", locality: "Lower Parel", address: "Senapati Bapat Marg", latitude: 18.9977, longitude: 72.8376, amenities: ["Parking", "Lift", "Power Backup", "Security", "Wi-Fi"], photos: [IMG.office1, IMG.office2], description: "Plug-and-play office for 45 seats with two cabins and a boardroom. Monthly rent.", outcome: "pending" },
  // Bengaluru (Priya)
  { by: 1, title: "2 BHK Flat near Indiranagar Metro", category: "RENT", propertyType: "APARTMENT", price: 38000, areaSqft: 1100, bhk: 2, bathrooms: 2, furnishing: "FURNISHED", floor: 5, totalFloors: 12, city: "Bengaluru", locality: "Indiranagar", address: "12th Main, HAL 2nd Stage", latitude: 12.9719, longitude: 77.6412, amenities: ["Parking", "Lift", "Power Backup", "Wi-Fi"], photos: [IMG.flat4, IMG.flat5], description: "Fully furnished, walking distance to the metro and tech parks. Ideal for working professionals." },
  { by: 1, title: "3 BHK Lake-view Apartment", category: "SALE", propertyType: "APARTMENT", price: 18500000, areaSqft: 1680, bhk: 3, bathrooms: 3, furnishing: "SEMI_FURNISHED", floor: 9, totalFloors: 18, city: "Bengaluru", locality: "Hebbal", address: "Outer Ring Road", latitude: 13.0358, longitude: 77.597, amenities: ["Parking", "Lift", "Swimming Pool", "Club House", "Security"], photos: [IMG.lake, IMG.flat3], description: "Spacious apartment overlooking Hebbal lake, in a township with clubhouse and pool." },
  { by: 1, title: "4 BHK Independent House in Koramangala", category: "SALE", propertyType: "INDEPENDENT_HOUSE", price: 58000000, areaSqft: 3600, bhk: 4, bathrooms: 4, furnishing: "SEMI_FURNISHED", totalFloors: 3, city: "Bengaluru", locality: "Koramangala", address: "5th Block", latitude: 12.9352, longitude: 77.6245, amenities: ["Parking", "Power Backup", "Security", "Park"], photos: [IMG.house1, IMG.house3], description: "Three-storey house on a 40x60 plot with terrace garden, two car parks and a rental unit." },
  { by: 1, title: "Co-living Room with Meals in Whitefield", category: "PG", propertyType: "PG", price: 14500, areaSqft: 160, bhk: 1, bathrooms: 1, furnishing: "FURNISHED", floor: 2, totalFloors: 4, city: "Bengaluru", locality: "Whitefield", address: "ITPL Main Road", latitude: 12.9698, longitude: 77.75, amenities: ["Wi-Fi", "Power Backup", "Security"], photos: [IMG.pg, IMG.flat2], description: "Private room in a managed co-living space. Meals, housekeeping and Wi-Fi included." },
  { by: 1, title: "Warehouse near Hosur Road", category: "COMMERCIAL", propertyType: "WAREHOUSE", price: 420000, areaSqft: 15000, bathrooms: 2, totalFloors: 1, city: "Bengaluru", locality: "Electronic City", address: "Hosur Road, Phase 2", latitude: 12.8452, longitude: 77.66, amenities: ["Parking", "Security", "Power Backup"], photos: [IMG.office2], description: "35 ft clear height, two loading docks, 24x7 truck access. Monthly rent." },
  // Hyderabad (Arjun)
  { by: 2, title: "4 BHK Luxury Villa in Jubilee Hills", category: "SALE", propertyType: "VILLA", price: 64000000, areaSqft: 4100, bhk: 4, bathrooms: 5, furnishing: "FURNISHED", totalFloors: 3, city: "Hyderabad", locality: "Jubilee Hills", address: "Road No. 36", latitude: 17.4326, longitude: 78.4071, amenities: ["Parking", "Swimming Pool", "Security", "Power Backup", "Park"], photos: [IMG.villa3, IMG.villa1, IMG.villa2], description: "Contemporary villa with private pool, double-height living room and landscaped lawn." },
  { by: 2, title: "Office Floor in HITEC City", category: "COMMERCIAL", propertyType: "OFFICE", price: 52000000, areaSqft: 4200, bathrooms: 2, furnishing: "FURNISHED", floor: 8, totalFloors: 15, city: "Hyderabad", locality: "HITEC City", address: "Madhapur", latitude: 17.4435, longitude: 78.3772, amenities: ["Parking", "Lift", "Power Backup", "Security"], photos: [IMG.office1, IMG.office2], description: "Plug-and-play office with 60 workstations, 2 cabins and a conference room." },
  { by: 2, title: "3 BHK Gated Community Flat in Gachibowli", category: "RENT", propertyType: "APARTMENT", price: 45000, areaSqft: 1750, bhk: 3, bathrooms: 3, furnishing: "SEMI_FURNISHED", floor: 12, totalFloors: 20, city: "Hyderabad", locality: "Gachibowli", address: "Financial District", latitude: 17.4401, longitude: 78.3489, amenities: ["Parking", "Lift", "Gym", "Swimming Pool", "Club House", "Security", "Gas Pipeline"], photos: [IMG.flat6, IMG.flat1], description: "Large 3 BHK in a premium gated community, 5 minutes from the Financial District." },
  { by: 2, title: "Residential Plot near Shamshabad", category: "PLOT", propertyType: "PLOT", price: 6500000, areaSqft: 2700, city: "Hyderabad", locality: "Shamshabad", address: "Near Airport Road", latitude: 17.2403, longitude: 78.4294, amenities: ["Security", "Park"], photos: [IMG.plot], description: "HMDA-approved, east-facing plot in a gated layout 10 minutes from the airport." },
  // Pune (Sana)
  { by: 3, title: "2 BHK Ready-to-move Flat in Wakad", category: "SALE", propertyType: "APARTMENT", price: 9200000, areaSqft: 980, bhk: 2, bathrooms: 2, furnishing: "UNFURNISHED", floor: 6, totalFloors: 14, city: "Pune", locality: "Wakad", address: "Datta Mandir Road", latitude: 18.5987, longitude: 73.7654, amenities: ["Parking", "Lift", "Gym", "Security"], photos: [IMG.flat6, IMG.flat5], description: "Well-ventilated flat close to schools and the upcoming metro line. Great first home." },
  { by: 3, title: "4 BHK Villa with Garden in Baner", category: "SALE", propertyType: "VILLA", price: 31000000, areaSqft: 3200, bhk: 4, bathrooms: 5, furnishing: "UNFURNISHED", totalFloors: 2, possession: "UNDER_CONSTRUCTION", possessionDate: "2027-06-30", city: "Pune", locality: "Baner", address: "Baner–Pashan Link Road", latitude: 18.559, longitude: 73.7868, amenities: ["Parking", "Swimming Pool", "Club House", "Park", "Security"], photos: [IMG.villa1, IMG.villa2], description: "Gated community villa with private garden, home theatre and staff quarters. Possession mid-2027." },
  { by: 3, title: "1 BHK Studio near Hinjewadi IT Park", category: "RENT", propertyType: "APARTMENT", price: 16000, areaSqft: 520, bhk: 1, bathrooms: 1, furnishing: "FURNISHED", floor: 3, totalFloors: 10, city: "Pune", locality: "Hinjewadi", address: "Phase 1", latitude: 18.5913, longitude: 73.7389, amenities: ["Lift", "Wi-Fi", "Power Backup", "Security"], photos: [IMG.flat2], description: "Compact furnished studio, 5 minutes to Phase 1 offices. Ideal for a single professional." },
  { by: 3, title: "Builder Floor in Kharadi", category: "SALE", propertyType: "BUILDER_FLOOR", price: 12500000, areaSqft: 1500, bhk: 3, bathrooms: 3, furnishing: "SEMI_FURNISHED", floor: 2, totalFloors: 4, city: "Pune", locality: "Kharadi", address: "EON IT Park Road", latitude: 18.5515, longitude: 73.9348, amenities: ["Parking", "Power Backup"], photos: [IMG.house3, IMG.flat3], description: "Independent floor with private terrace access, near EON IT Park.", outcome: "hide" },
  // Delhi NCR (Gurugram, Delhi, Noida) + Chennai (spread across brokers)
  { by: 0, title: "Girls PG with Meals in Sector 49", category: "PG", propertyType: "PG", price: 16500, areaSqft: 180, bhk: 1, bathrooms: 1, furnishing: "FURNISHED", floor: 2, totalFloors: 4, city: "Gurugram", locality: "Sector 49", address: "Sohna Road", latitude: 28.4089, longitude: 77.0526, amenities: ["Wi-Fi", "Power Backup", "Security"], photos: [IMG.pg], description: "Safe, managed PG for women with meals, laundry and 24x7 security." },
  { by: 1, title: "3 BHK Builder Floor in Vasant Kunj", category: "RENT", propertyType: "BUILDER_FLOOR", price: 85000, areaSqft: 1800, bhk: 3, bathrooms: 3, furnishing: "SEMI_FURNISHED", floor: 1, totalFloors: 4, city: "Delhi", locality: "Vasant Kunj", address: "Sector C", latitude: 28.52, longitude: 77.159, amenities: ["Parking", "Power Backup", "Security", "Park"], photos: [IMG.house2, IMG.flat1], description: "Spacious first-floor builder floor next to a park, close to the airport and malls." },
  { by: 2, title: "Commercial Plot on Noida Expressway", category: "PLOT", propertyType: "PLOT", price: 45000000, areaSqft: 10800, city: "Noida", locality: "Sector 135", address: "Noida–Greater Noida Expressway", latitude: 28.4985, longitude: 77.403, amenities: ["Security"], photos: [IMG.plot], description: "Freehold commercial plot with expressway frontage. Suitable for showroom or office." },
  { by: 2, title: "Beach-side Villa in Kelambakkam", category: "SALE", propertyType: "VILLA", price: 24000000, areaSqft: 2800, bhk: 3, bathrooms: 4, furnishing: "FURNISHED", totalFloors: 2, city: "Chennai", locality: "OMR", address: "Kelambakkam", latitude: 12.7864, longitude: 80.2207, amenities: ["Parking", "Swimming Pool", "Security", "Park"], photos: [IMG.house5, IMG.villa2], description: "Gated villa a short walk from the beach, with a private pool and sea breeze all year." },
  { by: 3, title: "2 BHK Independent House in Anna Nagar", category: "RENT", propertyType: "INDEPENDENT_HOUSE", price: 42000, areaSqft: 1300, bhk: 2, bathrooms: 2, furnishing: "UNFURNISHED", totalFloors: 1, city: "Chennai", locality: "Anna Nagar", address: "2nd Avenue", latitude: 13.085, longitude: 80.2101, amenities: ["Parking", "Gas Pipeline"], photos: [IMG.house4], description: "Ground-floor independent house with car park, in a quiet lane off 2nd Avenue." },
  { by: 1, title: "5 BHK Penthouse in Adyar", category: "SALE", propertyType: "APARTMENT", price: 75000000, areaSqft: 4800, bhk: 5, bathrooms: 5, furnishing: "FURNISHED", floor: 14, totalFloors: 14, city: "Chennai", locality: "Adyar", address: "Gandhi Nagar", latitude: 13.0012, longitude: 80.2565, amenities: ["Parking", "Lift", "Gym", "Swimming Pool", "Security", "Power Backup"], photos: [IMG.villa3, IMG.flat1], description: "Duplex penthouse with a private terrace pool. Contact details in description: 98xxxxxx", outcome: "reject" },
]

// ---------- run ----------
// --reset: delete the seed accounts (auth users, profiles, listings, enquiries via cascade, and their storage files)
async function reset() {
  const emails = [ADMIN_EMAIL, ...BROKERS.map((b) => b.email)]
  const { data } = await supabase.auth.admin.listUsers({ perPage: 1000 })
  for (const u of data.users.filter((u) => emails.includes(u.email ?? ""))) {
    const { data: files } = await supabase.storage.from(process.env.STORAGE_BUCKET ?? "property-images").list(u.id, { limit: 1000 })
    if (files?.length) await supabase.storage.from(process.env.STORAGE_BUCKET ?? "property-images").remove(files.map((f) => `${u.id}/${f.name}`))
    await prisma.profile.deleteMany({ where: { id: u.id } })
    await supabase.auth.admin.deleteUser(u.id)
  }
  console.log("Reset: seed accounts removed")
}

async function image(id: string) {
  const r = await fetch(photo(id))
  assert(r.ok, `download ${id}`)
  return new Blob([await r.arrayBuffer()], { type: "image/jpeg" })
}

async function upload(token: string, blobs: Blob[]) {
  const form = new FormData()
  blobs.forEach((b, i) => form.append("photos", b, `p${i}.jpg`))
  return call<{ path: string; url: string }[]>("POST", "/broker/uploads", { token, form, expect: 201 })
}

async function account(name: string, email: string, phone: string) {
  const r = await call("POST", "/auth/signup", { json: { name, email, phone, password: PASSWORD }, expect: 201 })
  assert.equal(r.profile.email, email)
  assert.equal(r.profile.phone, phone) // owner sees own phone
  if (r.session) return { id: r.profile.id as string, token: r.session.access_token as string, refresh: r.session.refresh_token as string }
  // "Confirm email" is on in Supabase: confirm via admin API, then sign in through the API
  await supabase.auth.admin.updateUserById(r.profile.id, { email_confirm: true })
  const l = await call("POST", "/auth/login", { json: { email, password: PASSWORD } })
  return { id: r.profile.id as string, token: l.session.access_token as string, refresh: l.session.refresh_token as string }
}

async function main() {
  await get("/../health").catch(() => {
    throw new Error(`API not reachable at ${API}. Start it: npm run dev`)
  })
  if (process.argv.includes("--reset")) await reset()
  if (await prisma.profile.findUnique({ where: { email: ADMIN_EMAIL } })) {
    console.log("Already seeded (admin account exists). Nothing to do.")
    return
  }

  step("Download photos")
  const blobs = Object.fromEntries(await Promise.all([...Object.values(IMG), ...AVATARS].map(async (id) => [id, await image(id)] as const)))
  ok(`${Object.keys(blobs).length} photos downloaded`)

  step("Accounts: 1 admin + 4 brokers via /auth/signup")
  const admin = await account("OnRent Admin", ADMIN_EMAIL, "+91 90000 00001")
  const brokers = []
  for (const b of BROKERS) brokers.push({ ...b, ...(await account(b.name, b.email, b.phone)) })
  ok("5 accounts signed up, each with a Profile")
  await call("POST", "/auth/signup", { json: { name: "Dup", email: BROKERS[0].email, phone: "+91 90000 00009", password: PASSWORD }, expect: 409 })
  ok("duplicate email → 409")
  await call("POST", "/auth/login", { json: { email: BROKERS[0].email, password: "wrong-password" }, expect: 401 })
  ok("wrong password → 401")
  await call("POST", "/auth/signup", { json: { name: "", email: "bad", phone: "1", password: "short" }, expect: 400 })
  ok("invalid signup body → 400 with field issues")

  await prisma.profile.update({ where: { id: admin.id }, data: { role: "ADMIN" } })
  assert.equal((await get("/auth/me", { token: admin.token })).role, "ADMIN")
  ok("admin promoted (role = ADMIN)")

  const fresh = await call("POST", "/auth/refresh", { json: { refresh_token: brokers[0].refresh } })
  await get("/auth/me", { token: fresh.session.access_token })
  ok("refresh token issues a working access token")

  step("Broker profiles: avatar upload + PATCH /auth/me")
  for (const [i, b] of brokers.entries()) {
    const [av] = await upload(b.token, [blobs[AVATARS[i]]])
    const me = await call("PATCH", "/auth/me", { token: b.token, json: { agency: b.agency, city: b.city, experienceYears: b.experienceYears, dealsClosed: b.dealsClosed, avatarPath: av.path } })
    assert.ok(me.avatarUrl?.includes("/storage/v1/object/public/"))
  }
  ok("4 profiles completed with avatars in Supabase Storage")
  await call("PATCH", "/auth/me", { token: brokers[0].token, json: { avatarPath: `${brokers[1].id}/x.jpg` }, expect: 400 })
  ok("can't point avatar at another user's file → 400")
  const form = new FormData()
  form.append("photos", new Blob(["<html>"], { type: "text/html" }), "x.html")
  await call("POST", "/broker/uploads", { token: brokers[0].token, form, expect: 400 })
  ok("non-image upload rejected → 400")

  step(`Listings: ${LISTINGS.length} across all categories and types`)
  const created: (L & { id: string })[] = []
  for (const l of LISTINGS) {
    const { by, photos, outcome, ...body } = l
    const paths = (await upload(brokers[by].token, photos.map((p) => blobs[p]))).map((u) => u.path)
    const p: any = await call("POST", "/broker/listings", { token: brokers[by].token, json: { ...body, state: STATE_OF[l.city], images: paths }, expect: 201 })
    assert.equal(p.status, "PENDING")
    assert.equal(p.images.length, photos.length)
    created.push({ ...l, id: p.id })
  }
  ok(`${created.length} listings created, all PENDING, photos uploaded`)
  const base = { ...LISTINGS[0], state: STATE_OF[LISTINGS[0].city], by: undefined, photos: undefined }
  await call("POST", "/broker/listings", { token: brokers[0].token, json: { ...base, images: [] }, expect: 400 })
  ok("listing without photos → 400")
  await call("POST", "/broker/listings", { token: brokers[0].token, json: { ...base, floor: 30, totalFloors: 10, images: ["x"] }, expect: 400 })
  ok("floor above total floors → 400")
  await call("POST", "/broker/listings", { token: brokers[0].token, json: { ...base, images: [`${brokers[1].id}/stolen.jpg`] }, expect: 400 })
  ok("can't attach another broker's photos → 400")
  assert.equal((await get("/properties")).total, 0)
  ok("pending listings are hidden from public search")

  step("Permissions")
  await get("/broker/stats", { expect: 401 })
  ok("guest → broker API 401")
  await get("/admin/users", { token: brokers[0].token, expect: 403 })
  ok("broker → admin API 403")
  const rahulsListing = created.find((l) => l.by === 0)!
  await call("PUT", `/broker/listings/${rahulsListing.id}`, { token: brokers[1].token, json: { ...base, images: ["x"] }, expect: 404 })
  await call("DELETE", `/broker/listings/${rahulsListing.id}`, { token: brokers[1].token, expect: 404 })
  ok("broker can't edit or delete another broker's listing → 404")
  await call("PATCH", `/broker/listings/${rahulsListing.id}/status`, { token: brokers[0].token, json: { status: "ACTIVE" }, expect: 409 })
  ok("broker can't self-publish a pending listing → 409")

  step("Admin moderation")
  const queue = await get(`/admin/listings?status=PENDING&pageSize=50`, { token: admin.token })
  assert.equal(queue.total, created.length)
  assert.ok(queue.items[0].owner.email, "admin sees broker contact")
  ok(`review queue shows all ${queue.total} pending, with broker contact`)
  const toReject = created.find((l) => l.outcome === "reject")!
  await call("PATCH", `/admin/listings/${toReject.id}`, { token: admin.token, json: { status: "REJECTED" }, expect: 400 })
  ok("reject without reason → 400")
  for (const l of created) {
    if (l.outcome === "pending") continue
    const json = l.outcome === "reject" ? { status: "REJECTED", reason: "Please remove phone numbers from the description and resubmit." } : { status: "ACTIVE" }
    await call("PATCH", `/admin/listings/${l.id}`, { token: admin.token, json })
  }
  const rejected = await get(`/broker/listings/${toReject.id}`, { token: brokers[toReject.by].token })
  assert.equal(rejected.status, "REJECTED")
  assert.match(rejected.rejectionReason, /phone numbers/)
  ok("approved the rest, rejected 1 (broker sees the reason), left 1 pending")

  step("Broker: hide a listing, edit one (goes back to review)")
  const toHide = created.find((l) => l.outcome === "hide")!
  await call("PATCH", `/broker/listings/${toHide.id}/status`, { token: brokers[toHide.by].token, json: { status: "INACTIVE" } })
  assert.equal((await get(`/properties/${toHide.id}`, { expect: 404 })).error, "Listing not found")
  ok("hidden listing disappears from public")
  const toEdit = created[0]
  const cur = await get(`/broker/listings/${toEdit.id}`, { token: brokers[0].token })
  const edited = await call("PUT", `/broker/listings/${toEdit.id}`, {
    token: brokers[0].token,
    json: { ...base, price: 41000000, images: cur.images.map((i: any) => i.path) },
  })
  assert.equal(edited.status, "PENDING")
  assert.equal(edited.price, 41000000)
  await get(`/properties/${toEdit.id}`, { expect: 404 })
  await call("PATCH", `/admin/listings/${toEdit.id}`, { token: admin.token, json: { status: "ACTIVE" } })
  toEdit.price = 41000000
  ok("edit → back to PENDING (off the site) → re-approved")

  step("Public search: every filter checked against the seed data")
  const live = created.filter((l) => !l.outcome)
  const total = async (qs: string) => (await get(`/properties?${qs}`)).total as number
  const expectTotal = async (qs: string, pred: (l: L) => boolean, label: string) => {
    const want = live.filter(pred).length
    assert.equal(await total(qs), want, `${label}: ${qs}`)
    return want
  }
  assert.equal(await total(""), live.length)
  ok(`${live.length} live listings`)
  for (const c of ["SALE", "RENT", "COMMERCIAL", "PLOT", "PG"]) await expectTotal(`category=${c}`, (l) => l.category === c, c)
  ok("category: Buy / Rent / Commercial / Plots / PG")
  for (const c of Object.keys(STATE_OF)) await expectTotal(`city=${encodeURIComponent(c)}`, (l) => l.city === c, c)
  await expectTotal("city=mumbai", (l) => l.city === "Mumbai", "case-insensitive city")
  for (const s of new Set(Object.values(STATE_OF))) await expectTotal(`state=${encodeURIComponent(s)}`, (l) => STATE_OF[l.city] === s, s)
  await expectTotal("q=pune%20maharashtra", (l) => l.city === "Pune", "q with state")
  ok("city (8 cities, case-insensitive), state, and state names in full-text search")
  for (const t of ["APARTMENT", "INDEPENDENT_HOUSE", "VILLA", "BUILDER_FLOOR", "OFFICE", "SHOP", "WAREHOUSE", "PLOT", "PG"]) await expectTotal(`type=${t}`, (l) => l.propertyType === t, t)
  ok("property type (all 9)")
  for (const b of [1, 2, 3]) await expectTotal(`bhk=${b}`, (l) => l.bhk === b, `bhk ${b}`)
  await expectTotal("bhk=4", (l) => (l.bhk ?? 0) >= 4, "4+")
  ok("BHK 1 / 2 / 3 / 4+")
  for (const f of ["FURNISHED", "SEMI_FURNISHED", "UNFURNISHED"]) await expectTotal(`furnishing=${f}`, (l) => l.furnishing === f, f)
  ok("furnishing")
  await expectTotal("min=10000000&max=50000000", (l) => l.price >= 1e7 && l.price <= 5e7, "budget")
  await expectTotal("max=50000", (l) => l.price <= 50000, "max only")
  ok("budget min / max")
  await expectTotal("amenity=Swimming%20Pool", (l) => l.amenities.includes("Swimming Pool"), "pool")
  await expectTotal("amenity=Gym&amenity=Lift", (l) => l.amenities.includes("Gym") && l.amenities.includes("Lift"), "gym+lift")
  ok("amenities (single and all-of)")
  const words = (l: L) => `${l.title} ${l.locality} ${l.city}`.toLowerCase().match(/[\p{L}\p{N}]+/gu)!
  for (const q of ["band", "Bandra West", "hitec", "villa", "koramangala house"])
    await expectTotal(`q=${encodeURIComponent(q)}`, (l) => q.toLowerCase().split(" ").every((w) => words(l).some((x) => x.startsWith(w))), `q ${q}`)
  ok("full-text search with prefix match ('band' → Bandra)")
  await expectTotal("category=RENT&city=Bengaluru&furnishing=FURNISHED", (l) => l.category === "RENT" && l.city === "Bengaluru" && l.furnishing === "FURNISHED", "combo")
  ok("combined filters")
  const asc = (await get("/properties?sort=price-asc&pageSize=50")).items.map((p: any) => p.price)
  assert.deepEqual(asc, [...asc].sort((a: number, b: number) => a - b))
  const desc = (await get("/properties?sort=price-desc&pageSize=50")).items.map((p: any) => p.price)
  assert.deepEqual(desc, [...desc].sort((a: number, b: number) => b - a))
  ok("sort price low→high and high→low")
  const p1 = await get("/properties?pageSize=6&page=1")
  const p2 = await get("/properties?pageSize=6&page=2")
  assert.equal(p1.pages, Math.ceil(live.length / 6))
  assert.ok(!p1.items.some((a: any) => p2.items.some((b: any) => a.id === b.id)))
  ok("pagination (no overlap between pages)")
  const inBox = (l: L, b: number[]) => l.longitude >= b[0] && l.longitude <= b[2] && l.latitude >= b[1] && l.latitude <= b[3]
  const mumbai = [72.75, 18.9, 73.0, 19.3]
  await expectTotal(`bbox=${mumbai}`, (l) => inBox(l, mumbai), "bbox Mumbai")
  const south = [76, 8, 81, 14]
  await expectTotal(`bbox=${south}`, (l) => inBox(l, south), "bbox south India")
  ok("map bounding box (Mumbai, South India)")
  const ids = live.slice(0, 3).map((l) => l.id)
  assert.equal(await total(ids.map((i) => `ids=${i}`).join("&") + "&ids=doesnotexist"), 3)
  ok("shortlist ids filter")
  await get("/properties?bhk=9", { expect: 400 })
  await get("/properties?amenity=Helipad", { expect: 400 })
  ok("bad filter values → 400")

  step("Detail pages, privacy, views")
  const d = await get(`/properties/${live[0].id}`)
  assert.equal(d.owner.name, BROKERS[live[0].by].name)
  assert.ok(!("phone" in d.owner) && !("email" in d.owner), "broker contact must not be public")
  assert.ok(!JSON.stringify(d).includes(BROKERS[live[0].by].phone))
  ok("detail shows broker name only, no phone/email anywhere in the payload")
  await get(`/properties/${created.find((l) => l.outcome === "pending")!.id}`, { expect: 404 })
  await get(`/properties/${toReject.id}`, { expect: 404 })
  ok("pending / rejected listings → 404 publicly")
  const views = [9, 7, 6, 5, 4, 3, 3, 2, 2, 1, 1, 1] // spread so "Top picks" / "Most viewed" have an order
  for (const [i, n] of views.entries()) for (let k = 0; k < n && live[i]; k++) await call("POST", `/properties/${live[i].id}/view`, { expect: 204 })
  assert.equal((await get(`/properties/${live[0].id}`)).viewCount, views[0])
  const popular = (await get("/properties?sort=popular&pageSize=3")).items
  assert.equal(popular[0].id, live[0].id)
  ok("view counter + 'most viewed' sort")
  const prof = await get(`/brokers/${brokers[0].id}`)
  assert.equal(prof.listings.length, live.filter((l) => l.by === 0).length)
  assert.ok(!("phone" in prof) && !("email" in prof))
  ok("broker profile lists their live listings, no contact details")
  const home = await get("/home")
  assert.ok(home.recommended.length && home.fresh.length === 4 && home.topBuys.length && home.cities.length === 8 && home.brokers.length === 4)
  assert.ok(home.recommended.every((p: any) => p.category !== "RENT" && p.category !== "PG"))
  ok("home: recommended (buy only), fresh, top picks, 8 cities, 4 brokers")
  const cities = await get("/cities")
  assert.equal(cities.find((c: any) => c.name === "Bengaluru").count, live.filter((l) => l.city === "Bengaluru").length)
  ok("city counts")

  step("Guest enquiries (rate limit 10 per 15 min per IP)")
  const guests = [
    { name: "Ananya Iyer", phone: "+91 98111 22334", email: "delivered@resend.dev", message: "Is the price negotiable? Would like to visit this weekend." },
    { name: "Karan Shah", phone: "+91 99870 55421", email: "onrent-karan.shah@mailinator.com", message: "Available from next month? Pet friendly?" },
    { name: "Priya Nair", phone: "+91 90040 77812", email: "onrent-priya.nair@mailinator.com", message: "Do you have a twin-sharing option?" },
    { name: "Vikram Rao", phone: "+91 98450 66120", email: "onrent-vikram.rao@mailinator.com", message: "Need this for a 50-seat team. Lock-in period?" },
    { name: "Sneha Kapoor", phone: "+91 97690 11823", email: "onrent-sneha.k@mailinator.com", message: "Please share society maintenance charges." },
    { name: "Rohit Verma", phone: "+91 98100 44556", email: "onrent-rohit.v@mailinator.com", message: "Is parking included in the rent?" },
    { name: "Meera Joshi", phone: "+91 98220 99887", email: "onrent-meera.j@mailinator.com", message: "Can I see it on Saturday morning?" },
  ]
  await call("POST", "/inquiries", { json: { propertyId: live[0].id, name: "X", phone: "12", email: "nope" }, expect: 400 })
  ok("invalid enquiry → 400")
  const rahul = brokers[0]
  const rahulLive = live.filter((l) => l.by === 0)
  // Ananya enquires on Rahul's listing but tries to route it to Priya: the API must ignore brokerId when propertyId is set
  await call("POST", "/inquiries", { json: { ...guests[0], propertyId: rahulLive[0].id, brokerId: brokers[1].id }, expect: 201 })
  for (const [i, g] of guests.slice(1, 5).entries()) await call("POST", "/inquiries", { json: { ...g, propertyId: rahulLive[i % rahulLive.length].id }, expect: 201 })
  await call("POST", "/inquiries", { json: { ...guests[5], propertyId: live.find((l) => l.by === 1)!.id }, expect: 201 })
  await call("POST", "/inquiries", { json: { ...guests[6], propertyId: live.find((l) => l.by === 2)!.id }, expect: 201 })
  await call("POST", "/inquiries", { json: { ...guests[6], name: "Meera Joshi", brokerId: rahul.id, message: "Looking for a 2 BHK in Bandra under 3 Cr." }, expect: 201 }) // from broker profile page
  ok("8 enquiries sent (listing pages + 1 from a broker profile)")
  await call("POST", "/inquiries", { json: { ...guests[1], propertyId: toHide.id }, expect: 404 })
  await call("POST", "/inquiries", { json: { ...guests[1], propertyId: live[0].id }, expect: 429 })
  ok("enquiry to a hidden listing → 404; 11th request in the window → 429")

  step("Broker notifications + 'Email my details'")
  const inbox = await get("/broker/inquiries?pageSize=20", { token: rahul.token })
  assert.equal(inbox.total, 6)
  assert.equal(inbox.unread, 6)
  assert.ok(inbox.items.some((i: any) => i.name === "Ananya Iyer"), "spoofed brokerId was ignored")
  assert.ok(inbox.items.some((i: any) => i.property === null), "profile enquiry has no property")
  assert.equal((await get("/broker/inquiries", { token: brokers[1].token })).total, 1)
  ok("Rahul's bell: 6 unread (incl. the one routed by listing, not by spoofed brokerId); Priya: 1")
  const stats = await get("/broker/stats", { token: rahul.token })
  assert.equal(stats.inquiries, 6)
  assert.equal(stats.unread, 6)
  assert.equal(stats.inReview, 1)
  assert.equal(stats.activeListings, rahulLive.length)
  ok("dashboard stats: active, in review, views, enquiries, unread")
  const two = inbox.items.slice(-2).map((i: any) => i.id)
  assert.equal((await call("PATCH", "/broker/inquiries/read", { token: rahul.token, json: { ids: two } })).updated, 2)
  assert.equal((await call("PATCH", "/broker/inquiries/read", { token: brokers[1].token, json: { ids: [inbox.items[0].id] } })).updated, 0)
  assert.equal((await get("/broker/inquiries", { token: rahul.token })).unread, 4)
  ok("mark as read → unread 4; other brokers can't touch Rahul's enquiries")
  const ananya = inbox.items.find((i: any) => i.name === "Ananya Iyer")
  const shared = await call("POST", `/broker/inquiries/${ananya.id}/share`, { token: rahul.token })
  assert.ok(shared.sharedAt && shared.isRead)
  await call("POST", `/broker/inquiries/${ananya.id}/share`, { token: rahul.token, expect: 409 })
  ok("'Email my details' sent through Resend (to delivered@resend.dev); second send → 409")

  step("Admin: block / unblock a broker")
  const sana = brokers[3]
  const sanaLive = live.filter((l) => l.by === 3).length
  await call("PATCH", `/admin/users/${admin.id}`, { token: admin.token, json: { isBlocked: true }, expect: 400 })
  ok("admins can't be blocked")
  await call("PATCH", `/admin/users/${sana.id}`, { token: admin.token, json: { isBlocked: true } })
  await get("/broker/stats", { token: sana.token, expect: 403 })
  await call("POST", "/auth/login", { json: { email: sana.email, password: PASSWORD }, expect: 403 })
  assert.equal(await total("city=Pune"), live.filter((l) => l.city === "Pune" && l.by !== 3).length)
  await get(`/brokers/${sana.id}`, { expect: 404 })
  ok(`blocked: token + login refused, her ${sanaLive} listings and profile vanish from public`)
  await call("PATCH", `/admin/users/${sana.id}`, { token: admin.token, json: { isBlocked: false } })
  await get("/broker/stats", { token: sana.token })
  assert.equal(await total(""), live.length)
  ok("unblocked: everything back")
  const users = await get("/admin/users?q=kulkarni", { token: admin.token })
  assert.equal(users.total, 1)
  ok("admin user search")

  step("Logout")
  const temp = await call("POST", "/auth/login", { json: { email: brokers[2].email, password: PASSWORD } })
  await call("POST", "/auth/logout", { token: temp.session.access_token, expect: 204 })
  await call("POST", "/auth/refresh", { json: { refresh_token: temp.session.refresh_token }, expect: 401 })
  ok("logout revokes the refresh token")

  console.log(`\n✅ ${passed} checks passed. Seed data is live.\n`)
  console.log("Accounts (password for all: " + PASSWORD + ")")
  console.log(`  admin   ${ADMIN_EMAIL}`)
  for (const b of BROKERS) console.log(`  broker  ${b.email}`)
}

main()
  .catch((e) => {
    console.error("\n❌", e.message)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
