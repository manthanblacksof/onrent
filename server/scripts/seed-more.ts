// Extra demo data on top of `npm run seed`: 24 more live listings (real neighbourhood coordinates so they land
// correctly on the map / bbox search), 3–4 photos each, view counts and guest enquiries.
// Needs the API running (npm run dev) and the seed accounts. Run once: npm run seed:more (seed:reset removes it all again).
import { prisma } from "../src/db.ts"
import { STATE_OF } from "./states.ts"

const API = process.env.API_URL ?? "http://localhost:4000/api"
const PASSWORD = "OnRent#2026"
const BROKERS = ["rahul.mehta", "priya.desai", "arjun.reddy", "sana.kulkarni"].map((n) => `onrent-${n}@mailinator.com`)

async function call<T = any>(method: string, path: string, { token, json, form }: { token?: string; json?: unknown; form?: FormData } = {}): Promise<T> {
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = `Bearer ${token}`
  if (json !== undefined) headers["Content-Type"] = "application/json"
  const res = await fetch(API + path, { method, headers, body: form ?? (json !== undefined ? JSON.stringify(json) : undefined) })
  const body = await res.json().catch(() => undefined)
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status}: ${JSON.stringify(body)}`)
  return body as T
}
const login = async (email: string) => (await call("POST", "/auth/login", { json: { email, password: PASSWORD } })).session.access_token as string

// Same Unsplash photos as seed.ts (known to resolve)
const IMG = {
  flat1: "1502672260266-1c1ef2d93688", flat2: "1522708323590-d24dbb6b0267", flat3: "1560448204-e02f11c3d0e2",
  flat4: "1493809842364-78817add7ffb", flat5: "1484154218962-a197022b5858", flat6: "1605276374104-dee2a0ed3cd6",
  villa1: "1600585154340-be6161a56a0c", villa2: "1600596542815-ffad4c1539a9", villa3: "1613977257363-707ba9348227",
  house1: "1570129477492-45c003edd2be", house2: "1564013799919-ab600027ffc6", house3: "1512917774080-9991f1c4c750",
  house4: "1613490493576-7fde63acd811", house5: "1580587771525-78b9dba3b914", lake: "1600607687939-ce8a6c25118c",
  office1: "1497366216548-37526070297c", office2: "1486406146926-c627a92ad1ab", plot: "1500382017468-9049fed747ef",
  pg: "1555854877-bab0e564b8d5",
}
const I = IMG
type L = Record<string, unknown> & { by: number; photos: string[] }
const apt = (furnishing: string, amenities: string[]) => ({ propertyType: "APARTMENT", furnishing, amenities })

// Listings need at least 4 photos (ListingInput): pad short lists with other stock photos.
const atLeast4 = (p: string[]) => [...new Set([...p, ...Object.values(IMG)])].slice(0, Math.max(4, p.length))
const LISTINGS: L[] = ([
  // Mumbai (Rahul)
  { by: 0, title: "2 BHK Sea-breeze Flat in Juhu", category: "RENT", ...apt("FURNISHED", ["Parking", "Lift", "Security", "Power Backup"]), price: 110000, areaSqft: 1050, bhk: 2, bathrooms: 2, floor: 6, totalFloors: 12, city: "Mumbai", locality: "Juhu", address: "Juhu Tara Road", latitude: 19.1075, longitude: 72.8263, photos: [I.flat2, I.flat4, I.flat5, I.flat1], description: "Five minutes' walk to Juhu beach, fully furnished with a sit-out balcony." },
  { by: 0, title: "3 BHK Skyline Apartment in Worli", category: "SALE", ...apt("SEMI_FURNISHED", ["Parking", "Lift", "Gym", "Swimming Pool", "Club House", "Security"]), price: 78000000, areaSqft: 1850, bhk: 3, bathrooms: 4, floor: 38, totalFloors: 60, city: "Mumbai", locality: "Worli", address: "Dr Annie Besant Road", latitude: 19.0176, longitude: 72.817, photos: [I.flat3, I.flat1, I.lake, I.flat6], description: "High-floor apartment with sea and Sea Link views, deck lounge and concierge." },
  { by: 0, title: "1 BHK Starter Home in Goregaon East", category: "SALE", ...apt("UNFURNISHED", ["Lift", "Security", "Gas Pipeline"]), price: 11500000, areaSqft: 560, bhk: 1, bathrooms: 1, floor: 9, totalFloors: 21, city: "Mumbai", locality: "Goregaon East", address: "Film City Road", latitude: 19.1663, longitude: 72.8526, photos: [I.flat5, I.flat2, I.flat4], description: "Compact 1 BHK near the Western Express Highway and Metro Line 7." },
  { by: 0, title: "Co-working Floor in Andheri East", category: "COMMERCIAL", propertyType: "OFFICE", furnishing: "FURNISHED", amenities: ["Parking", "Lift", "Power Backup", "Wi-Fi", "Security"], price: 480000, areaSqft: 5200, bathrooms: 4, floor: 4, totalFloors: 9, city: "Mumbai", locality: "Andheri East", address: "Chakala, Andheri–Kurla Road", latitude: 19.1136, longitude: 72.8697, photos: [I.office1, I.office2, I.flat3], description: "80-seat floor near Chakala metro, two meeting rooms and a pantry. Monthly rent." },
  // Bengaluru (Priya)
  { by: 1, title: "3 BHK Corner Flat in HSR Layout", category: "SALE", ...apt("SEMI_FURNISHED", ["Parking", "Lift", "Gym", "Power Backup", "Security"]), price: 21500000, areaSqft: 1620, bhk: 3, bathrooms: 3, floor: 4, totalFloors: 8, city: "Bengaluru", locality: "HSR Layout", address: "Sector 2, 27th Main", latitude: 12.9116, longitude: 77.6474, photos: [I.flat6, I.flat3, I.flat1, I.flat4], description: "East-facing corner unit with cross ventilation, close to the startup hub of HSR." },
  { by: 1, title: "Heritage Independent House in Jayanagar", category: "SALE", propertyType: "INDEPENDENT_HOUSE", furnishing: "UNFURNISHED", amenities: ["Parking", "Park", "Gas Pipeline"], price: 42000000, areaSqft: 2600, bhk: 4, bathrooms: 3, totalFloors: 2, city: "Bengaluru", locality: "Jayanagar", address: "4th Block", latitude: 12.9308, longitude: 77.5838, photos: [I.house2, I.house1, I.house4], description: "Two-storey family home on a tree-lined street, minutes from the 4th Block shopping complex." },
  { by: 1, title: "2 BHK Gated Flat on Sarjapur Road", category: "RENT", ...apt("SEMI_FURNISHED", ["Parking", "Lift", "Swimming Pool", "Club House", "Security", "Power Backup"]), price: 34000, areaSqft: 1180, bhk: 2, bathrooms: 2, floor: 11, totalFloors: 19, city: "Bengaluru", locality: "Sarjapur Road", address: "Near Wipro Corporate Office", latitude: 12.901, longitude: 77.687, photos: [I.lake, I.flat5, I.flat2], description: "Large township with pool and clubhouse, easy reach to the ORR tech parks." },
  { by: 1, title: "Villa Plot in Yelahanka", category: "PLOT", propertyType: "PLOT", amenities: ["Security", "Park"], price: 9800000, areaSqft: 2400, city: "Bengaluru", locality: "Yelahanka", address: "Doddaballapur Road", latitude: 13.1007, longitude: 77.5963, photos: [I.plot, I.villa2], description: "BMRDA-approved plot in a gated layout, 25 minutes from the airport." },
  // Hyderabad (Arjun)
  { by: 2, title: "4 BHK Duplex in Banjara Hills", category: "SALE", propertyType: "VILLA", furnishing: "FURNISHED", amenities: ["Parking", "Swimming Pool", "Security", "Power Backup", "Park"], price: 82000000, areaSqft: 5200, bhk: 4, bathrooms: 5, totalFloors: 2, city: "Hyderabad", locality: "Banjara Hills", address: "Road No. 12", latitude: 17.4156, longitude: 78.4347, photos: [I.villa1, I.villa3, I.villa2, I.house5], description: "Duplex with home office, private pool and a landscaped courtyard." },
  { by: 2, title: "2 BHK Flat near Kondapur Botanical Garden", category: "RENT", ...apt("FURNISHED", ["Parking", "Lift", "Gym", "Security", "Power Backup"]), price: 32000, areaSqft: 1250, bhk: 2, bathrooms: 2, floor: 7, totalFloors: 14, city: "Hyderabad", locality: "Kondapur", address: "Botanical Garden Road", latitude: 17.47, longitude: 78.357, photos: [I.flat4, I.flat6, I.flat2], description: "Furnished flat, 10 minutes to HITEC City and Gachibowli offices." },
  { by: 2, title: "Boys PG near Kukatpally Metro", category: "PG", propertyType: "PG", furnishing: "FURNISHED", amenities: ["Wi-Fi", "Power Backup", "Security"], price: 9500, areaSqft: 140, bhk: 1, bathrooms: 1, floor: 3, totalFloors: 5, city: "Hyderabad", locality: "Kukatpally", address: "KPHB Colony", latitude: 17.4948, longitude: 78.3996, photos: [I.pg, I.flat5], description: "Twin-sharing rooms with three meals, laundry and Wi-Fi, 2 minutes to the metro." },
  { by: 2, title: "Retail Space in Manikonda", category: "COMMERCIAL", propertyType: "SHOP", amenities: ["Parking", "Power Backup", "Security"], price: 95000, areaSqft: 900, bathrooms: 1, floor: 0, totalFloors: 3, city: "Hyderabad", locality: "Manikonda", address: "Main Road, Puppalaguda", latitude: 17.404, longitude: 78.386, photos: [I.office2, I.office1], description: "Ground-floor showroom with glass frontage on the busy Manikonda main road. Monthly rent." },
  // Pune (Sana)
  { by: 3, title: "3 BHK Bungalow in Koregaon Park", category: "SALE", propertyType: "INDEPENDENT_HOUSE", furnishing: "SEMI_FURNISHED", amenities: ["Parking", "Security", "Park", "Power Backup"], price: 68000000, areaSqft: 3400, bhk: 3, bathrooms: 4, totalFloors: 2, city: "Pune", locality: "Koregaon Park", address: "Lane 6", latitude: 18.5362, longitude: 73.894, photos: [I.house1, I.house3, I.house5, I.villa2], description: "Old-Pune bungalow with mature trees and a large garden in the city's greenest lane." },
  { by: 3, title: "2 BHK near Viman Nagar Phoenix Mall", category: "RENT", ...apt("FURNISHED", ["Parking", "Lift", "Gym", "Security"]), price: 30000, areaSqft: 1020, bhk: 2, bathrooms: 2, floor: 8, totalFloors: 12, city: "Pune", locality: "Viman Nagar", address: "Nagar Road", latitude: 18.5679, longitude: 73.9143, photos: [I.flat1, I.flat4, I.flat5], description: "Furnished flat close to the airport, Phoenix Mall and Kharadi IT park." },
  { by: 3, title: "3 BHK Garden Flat in Aundh", category: "SALE", ...apt("SEMI_FURNISHED", ["Parking", "Lift", "Club House", "Park", "Security"]), price: 16800000, areaSqft: 1450, bhk: 3, bathrooms: 3, floor: 1, totalFloors: 7, city: "Pune", locality: "Aundh", address: "ITI Road", latitude: 18.559, longitude: 73.807, photos: [I.flat3, I.lake, I.flat6], description: "First-floor flat with a private garden deck, walking distance to ITI Road cafés." },
  { by: 3, title: "Office Suite in Magarpatta City", category: "COMMERCIAL", propertyType: "OFFICE", furnishing: "FURNISHED", amenities: ["Parking", "Lift", "Power Backup", "Wi-Fi", "Security"], price: 21000000, areaSqft: 1800, bathrooms: 2, floor: 5, totalFloors: 10, city: "Pune", locality: "Hadapsar", address: "Magarpatta City", latitude: 18.515, longitude: 73.926, photos: [I.office1, I.office2], description: "Ready office with 30 workstations and a cabin inside the Magarpatta IT township." },
  // Delhi NCR (Rahul + Priya)
  { by: 0, title: "4 BHK Golf-view Apartment in DLF Phase 5", category: "SALE", ...apt("FURNISHED", ["Parking", "Lift", "Gym", "Swimming Pool", "Club House", "Security", "Power Backup"]), price: 92000000, areaSqft: 4200, bhk: 4, bathrooms: 5, floor: 16, totalFloors: 30, city: "Gurugram", locality: "DLF Phase 5", address: "Golf Course Road", latitude: 28.4425, longitude: 77.1006, photos: [I.flat6, I.villa3, I.flat3, I.lake], description: "Luxury apartment overlooking the golf course, with servant room and three car parks." },
  { by: 1, title: "2 BHK Flat near Sector 62 Metro", category: "RENT", ...apt("SEMI_FURNISHED", ["Parking", "Lift", "Power Backup", "Security"]), price: 26000, areaSqft: 1050, bhk: 2, bathrooms: 2, floor: 10, totalFloors: 16, city: "Noida", locality: "Sector 62", address: "Electronic City Metro", latitude: 28.627, longitude: 77.365, photos: [I.flat2, I.flat4, I.flat1], description: "Close to the IT offices of Sector 62 and a 3-minute walk to the metro." },
  { by: 0, title: "Studio Builder Floor in Hauz Khas", category: "RENT", propertyType: "BUILDER_FLOOR", furnishing: "FURNISHED", amenities: ["Power Backup", "Wi-Fi", "Security"], price: 42000, areaSqft: 600, bhk: 1, bathrooms: 1, floor: 2, totalFloors: 4, city: "Delhi", locality: "Hauz Khas", address: "Hauz Khas Village", latitude: 28.5494, longitude: 77.2001, photos: [I.flat5, I.house4, I.flat2], description: "Designer studio overlooking the deer park, steps from Hauz Khas Village." },
  { by: 1, title: "3 BHK DDA Flat in Dwarka Sector 10", category: "SALE", ...apt("UNFURNISHED", ["Parking", "Park", "Security", "Gas Pipeline"]), price: 15500000, areaSqft: 1400, bhk: 3, bathrooms: 2, floor: 3, totalFloors: 4, city: "Delhi", locality: "Dwarka Sector 10", address: "Near Sector 10 Metro", latitude: 28.5823, longitude: 77.05, photos: [I.house2, I.flat3], description: "Spacious DDA flat with park view, close to the metro and IGI airport." },
  // Chennai (Arjun + Sana)
  { by: 2, title: "2 BHK Flat near Velachery Phoenix", category: "RENT", ...apt("SEMI_FURNISHED", ["Parking", "Lift", "Power Backup", "Security"]), price: 28000, areaSqft: 1080, bhk: 2, bathrooms: 2, floor: 5, totalFloors: 9, city: "Chennai", locality: "Velachery", address: "100 Feet Road", latitude: 12.975, longitude: 80.221, photos: [I.flat4, I.flat1, I.flat6], description: "Near Phoenix MarketCity and the MRTS station, in a well-kept society." },
  { by: 3, title: "Shop in T. Nagar Shopping District", category: "COMMERCIAL", propertyType: "SHOP", amenities: ["Power Backup", "Security"], price: 36000000, areaSqft: 750, bathrooms: 1, floor: 0, totalFloors: 5, city: "Chennai", locality: "T. Nagar", address: "Usman Road", latitude: 13.0418, longitude: 80.2341, photos: [I.office2], description: "High-footfall ground-floor shop on Usman Road, ideal for textiles or jewellery." },
  { by: 2, title: "3 BHK Premium Apartment in Nungambakkam", category: "SALE", ...apt("FURNISHED", ["Parking", "Lift", "Gym", "Swimming Pool", "Security", "Power Backup"]), price: 48000000, areaSqft: 2100, bhk: 3, bathrooms: 3, floor: 7, totalFloors: 10, city: "Chennai", locality: "Nungambakkam", address: "Khader Nawaz Khan Road", latitude: 13.06, longitude: 80.242, photos: [I.flat3, I.villa1, I.flat6, I.flat5], description: "Elegant apartment off Khader Nawaz Khan Road, in the heart of the city." },
  { by: 3, title: "Warehouse near Porur Junction", category: "COMMERCIAL", propertyType: "WAREHOUSE", amenities: ["Parking", "Security", "Power Backup"], price: 280000, areaSqft: 12000, bathrooms: 2, totalFloors: 1, city: "Chennai", locality: "Porur", address: "Mount–Poonamallee Road", latitude: 13.0382, longitude: 80.1565, photos: [I.office2, I.plot], description: "28 ft clear height, two docks and 24x7 truck access off the bypass. Monthly rent." },
] satisfies L[]).map((l) => ({ ...l, photos: atLeast4(l.photos) }))

const GUESTS = [
  ["Aditya Kulkarni", "+91 98201 44120", "Is this still available? Can I visit on Sunday?"],
  ["Neha Sharma", "+91 99300 18874", "What is the maintenance per month?"],
  ["Farhan Ali", "+91 97690 22451", "Is the price negotiable for a quick close?"],
  ["Divya Menon", "+91 98450 77301", "Are pets allowed? I have a small dog."],
  ["Siddharth Jain", "+91 98111 60233", "Please share the floor plan and the exact address."],
  ["Lakshmi Narayanan", "+91 94440 51872", "Looking to move in by the 1st. Is a 6-month lease possible?"],
  ["Rohan Gupta", "+91 99100 33987", "Is covered parking included?"],
  ["Ishita Bose", "+91 98300 41256", "Do you have similar options nearby under budget?"],
]

async function main() {
  await fetch(API + "/../health").catch(() => {
    throw new Error(`API not reachable at ${API}. Start it: npm run dev`)
  })
  if (await prisma.property.findFirst({ where: { title: LISTINGS[0].title as string } })) {
    console.log("Extra data already added. Nothing to do.")
    return
  }
  const tokens = await Promise.all(BROKERS.map(login))

  const ids = [...new Set(LISTINGS.flatMap((l) => l.photos))]
  const blobs = Object.fromEntries(
    await Promise.all(
      ids.map(async (id) => {
        const r = await fetch(`https://images.unsplash.com/photo-${id}?w=1200&q=70&auto=format&fit=crop`)
        if (!r.ok) throw new Error(`photo ${id} → ${r.status}`)
        return [id, new Blob([await r.arrayBuffer()], { type: "image/jpeg" })] as const
      }),
    ),
  )

  const created: { id: string; ownerId: string }[] = []
  for (const { by, photos, ...body } of LISTINGS) {
    const form = new FormData()
    photos.forEach((p, i) => form.append("photos", blobs[p], `p${i}.jpg`))
    const paths = (await call<{ path: string }[]>("POST", "/broker/uploads", { token: tokens[by], form })).map((u) => u.path)
    const p = await call("POST", "/broker/listings", { token: tokens[by], json: { ...body, state: STATE_OF[body.city as string], images: paths } })
    // Spread views so "Most viewed" isn't all zeros
    await prisma.property.update({ where: { id: p.id }, data: { viewCount: 3 + ((created.length * 7) % 40) } })
    created.push({ id: p.id, ownerId: p.ownerId })
    console.log(`  ✓ ${body.title} (${body.city}) — ${paths.length} photos`)
  }

  // Enquiries go straight to the DB: the public endpoint allows 10 per 15 min per IP.
  const day = 24 * 60 * 60 * 1000
  const inquiries = created.flatMap((p, i) =>
    Array.from({ length: (i % 3) + 1 }, (_, k) => {
      const [name, phone, message] = GUESTS[(i + k * 3) % GUESTS.length]
      return {
        brokerId: p.ownerId,
        propertyId: p.id,
        name,
        phone,
        email: `onrent-${name.toLowerCase().replace(/[^a-z]+/g, ".")}@mailinator.com`,
        message,
        isRead: (i + k) % 3 === 0,
        createdAt: new Date(Date.now() - ((i * 5 + k * 11) % 14) * day - k * 3600_000),
      }
    }),
  )
  await prisma.inquiry.createMany({ data: inquiries })

  console.log(`\n✅ ${created.length} live listings, ${LISTINGS.reduce((n, l) => n + l.photos.length, 0)} photos, ${inquiries.length} enquiries added.`)
}

main()
  .catch((e) => {
    console.error("\n❌", e.message)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
