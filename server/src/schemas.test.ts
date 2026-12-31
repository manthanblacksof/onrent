import assert from "node:assert/strict"
import { test } from "node:test"
import { AdminUsers, AdminUserUpdate, canResetByEmail, InquiryInput, latestPerBroker, ListingInput, profileChanges, ProfileUpdate, Search, Signup, tsQuery } from "./schemas.ts"

test("search query parsing", () => {
  const s = Search.parse({ q: "", bhk: "4", min: "", amenity: "Gym", bbox: "72.8,18.9,73,19.2", page: "2" })
  assert.equal(s.q, undefined)
  assert.equal(s.min, undefined)
  assert.equal(s.bhk, 4)
  assert.deepEqual(s.amenity, ["Gym"])
  assert.deepEqual(s.bbox, [72.8, 18.9, 73, 19.2])
  assert.equal(s.page, 2)
  assert.equal(s.sort, "newest")
  assert.deepEqual(latestPerBroker([{ id: "1", ownerId: "a" }, { id: "2", ownerId: "a" }, { id: "3", ownerId: "b" }, { id: "4", ownerId: "a" }], 2), ["1", "2", "3"])
  assert.throws(() => Search.parse({ amenity: ["Gym", "Helipad"] }))
  assert.throws(() => Search.parse({ bbox: "1,2,3" }))
  assert.equal(Search.parse({ postedBy: "OWNER" }).postedBy, "OWNER")
  assert.equal(Search.parse({ postedBy: "" }).postedBy, undefined)
  assert.throws(() => Search.parse({ postedBy: "ADMIN" }))
})

test("tsQuery strips operators and prefix-matches words", () => {
  assert.equal(tsQuery("Bandra West!"), "bandra:* & west:*")
  assert.equal(tsQuery("x' | b & !c"), "x:* & b:* & c:*")
  assert.equal(tsQuery("!!! ''"), null)
  assert.equal(tsQuery("Kothrud Pune location"), "kothrud:* & pune:*")
  assert.equal(tsQuery("property in Baner"), "baner:*")
  assert.equal(tsQuery("near me"), null) // filler only: no text filter
})

test("admin user update takes only the two switches", () => {
  assert.deepEqual(AdminUserUpdate.parse({ emailVerified: true, role: "ADMIN" }), { emailVerified: true })
  assert.throws(() => AdminUserUpdate.parse({}))
  assert.throws(() => AdminUserUpdate.parse({ emailVerified: "yes" }))
})

test("public inboxes can't reset a password by email", () => {
  assert.equal(canResetByEmail("onrent-rahul.mehta@mailinator.com"), false)
  assert.equal(canResetByEmail("X@MAILINATOR.COM"), false)
  assert.equal(canResetByEmail("broker@gmail.com"), true)
  assert.equal(canResetByEmail("a@notmailinator.com"), true)
})

test("account type: owner or broker, never a role", () => {
  const base = { name: "A", phone: "+91 98111 22334", email: "a@b.co", password: "12345678" }
  assert.equal(Signup.parse(base).accountType, "BROKER")
  assert.equal(Signup.parse({ ...base, accountType: "OWNER" }).accountType, "OWNER")
  assert.throws(() => Signup.parse({ ...base, accountType: "ADMIN" }))
  assert.ok(!("role" in Signup.parse({ ...base, role: "ADMIN" })))
  assert.deepEqual(ProfileUpdate.parse({ name: "B" }), { name: "B" }) // a partial update must not reset the type
  assert.throws(() => ProfileUpdate.parse({ accountType: "ADMIN" }))
})

test("admin user list filters by account type", () => {
  assert.equal(AdminUsers.parse({ type: "OWNER" }).type, "OWNER")
  assert.equal(AdminUsers.parse({ type: "" }).type, undefined)
  assert.throws(() => AdminUsers.parse({ type: "ADMIN" }))
})

test("owners keep no agency or experience", () => {
  const cleared = { agency: null, experienceYears: 0 }
  assert.deepEqual(profileChanges("BROKER", { accountType: "OWNER", agency: "X" }), { accountType: "OWNER", ...cleared })
  assert.deepEqual(profileChanges("OWNER", { agency: "X", experienceYears: 9 }), cleared)
  assert.deepEqual(profileChanges("OWNER", { accountType: "BROKER", agency: "X" }), { accountType: "BROKER", agency: "X" })
  assert.deepEqual(profileChanges("BROKER", { name: "B" }), { name: "B" })
})

test("inquiry needs a target", () => {
  const base = { name: "A", phone: "+91 98111 22334", email: "a@b.co" }
  assert.throws(() => InquiryInput.parse(base))
  assert.equal(InquiryInput.parse({ ...base, propertyId: "p1", message: "" }).message, undefined)
})

test("listing validation", () => {
  const ok = { title: "T", description: "D", category: "SALE", propertyType: "APARTMENT", price: "100", areaSqft: "50", state: "Maharashtra", city: "Pune", locality: "Baner", address: "X", latitude: "18.5", longitude: "73.8", images: ["u/1.jpg", "u/2.jpg", "u/3.jpg", "u/4.jpg"], amenities: ["Gym", "Gym"], bhk: "" }
  const v = ListingInput.parse(ok)
  assert.equal(v.price, 100)
  assert.equal(v.bhk, undefined)
  assert.deepEqual(v.amenities, ["Gym"])
  assert.throws(() => ListingInput.parse({ ...ok, images: [] }))
  assert.throws(() => ListingInput.parse({ ...ok, images: ok.images.slice(0, 3) }), /at least 4 photos/)
  assert.throws(() => ListingInput.parse({ ...ok, floor: 9, totalFloors: 3 }))
})
