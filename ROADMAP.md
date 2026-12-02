# OnRent — Roadmap

Stack: Next.js 16 (App Router, Cache Components) · shadcn/ui (Base UI) · Tailwind v4 · Supabase (Auth, Postgres, Storage) · Prisma.
Schema draft: `prisma/schema.prisma`. Theme tokens: `src/app/globals.css`.

## UI phases (dummy data from `src/lib/mock-data.ts`)

- [x] **UI 1 — Home + broker side**: home, broker login/signup, dashboard overview, listings table (status toggle, delete), add/edit listing form with photo gallery, enquiries.
- [x] **UI 2 — Discovery**: `/properties` results with filters (city, locality, price, BHK, type, amenities), sort, list/map toggle; `/properties/[id]` detail with gallery, specs, enquiry form (broker contact stays private); `/shortlist`.
- [x] **UI 3 — Map**: map view with lat/lng markers (Leaflet + OpenStreetMap, no API key), map pin picker in the listing form.
- [x] **UI 4 — Admin**: review queue (approve/reject + reason), spam moderation, user list (block/unblock).

## Backend phases

Separate Express 5 API in `server/` (Prisma 7 + pg adapter, Supabase Auth + Storage, zod validation). Run everything: `npm run setup` once, then `npm run dev` (API on :4000 via nodemon + Next via concurrently). The browser calls same-origin `/api/*`, rewritten by `next.config.ts` to the API (`API_ORIGIN`, default http://localhost:4000), so there is no CORS. `next build` prerenders public pages from the API, so it must be running.

- [x] **BE 1 — Supabase + Prisma**: `server/prisma`, migration `0001_init` applied (generated `tsvector` + GIN on it and `amenities`, RLS on with no policies).
- [x] **BE 2 — Auth (API)**: `/api/auth/signup|login|refresh|logout|me`; Supabase JWT verified in `auth` middleware; `requireRole`. Frontend: store tokens, guard `/broker/*` + `/admin/*` in `proxy.ts`.
- [x] **BE 3 — Listings CRUD (API)**: `/api/broker/uploads` → storage paths → `POST/PUT /api/broker/listings`; edits go back to `PENDING`.
- [x] **BE 4 — Search (API)**: `GET /api/properties` filters, prefix full-text `q`, `bbox`, sort, pagination.
- [x] **BE 5 — Leads (API)**: `POST /api/inquiries` (rate-limited), broker inbox + unread, share-details email (Resend), view count, `/api/broker/stats`.
- [x] **BE 6 — Admin (API)**: review queue, approve/reject with reason, user list, block/unblock (blocked users' listings vanish from public queries).
- [x] **FE wiring**: public pages read cached API data (`src/lib/server.ts`, tag `properties`); broker pages call the API with the httpOnly-cookie token; mutations are server actions (`src/lib/actions.ts`); `src/proxy.ts` refreshes tokens and gates `/broker/*`. Guest enquiries, views and sign-in go browser → API so rate limits are per visitor.
- [x] **Broker settings**: `/broker/settings` (agency, city, photo, years, deals, phone).
- [ ] **Later**: marker clustering if the map outgrows 50 pins; orphaned-upload cleanup; per-visitor view dedupe (all marked `ponytail:` in code).

### API (`server/`, port 4000, `npm run dev`)

| Page | Endpoint |
|---|---|
| Home | `GET /api/home` |
| /properties | `GET /api/properties?q&category&city&type&bhk&furnishing&min&max&amenity&bbox&sort&page&pageSize` |
| /properties/[id] | `GET /api/properties/:id` (+1 view) · `POST /api/inquiries` |
| /brokers/[id] | `GET /api/brokers/:id` · `POST /api/inquiries` (brokerId) |
| Login / signup | `POST /api/auth/login`, `/signup`, `/refresh`, `/logout` · `GET/PATCH /api/auth/me` |
| Broker overview | `GET /api/broker/stats` |
| Listings | `GET /api/broker/listings`, `GET/PUT/DELETE /api/broker/listings/:id`, `PATCH …/:id/status`, `POST /api/broker/listings`, `POST /api/broker/uploads` (multipart `photos`) |
| Enquiries + bell | `GET /api/broker/inquiries?unread&page`, `PATCH /api/broker/inquiries/read`, `POST /api/broker/inquiries/:id/share` |
| Admin | `GET /api/admin/listings?status`, `PATCH /api/admin/listings/:id`, `GET /api/admin/users?q`, `PATCH /api/admin/users/:id` |

Seed + end-to-end test (API must be running): `cd server && npm run seed` (57 checks, leaves 1 admin, 4 brokers, 23 listings, enquiries). `npm run seed:reset` wipes the seed accounts and reruns. Password for seed accounts: `OnRent#2026`.

Auth: `Authorization: Bearer <access_token>`. Errors: `{ error, issues? }`. Making an admin: `UPDATE "Profile" SET role = 'ADMIN' WHERE email = '…'`.

## File structure

```
server/                           Express API: src/index.ts, routes/, middleware.ts, schemas.ts (zod), prisma/
src/
  app/
    globals.css                   theme tokens: colors, status tints, surface, shadows
    layout.tsx                    root: fonts, toaster
    (public)/                     guest pages: header + footer
      page.tsx                    home
      properties/                 UI 2: results + [id] detail
      shortlist/                  UI 2
    broker/
      (auth)/login, signup        split-screen auth
      (dashboard)/                sidebar shell
        page.tsx                  overview
        listings/                 table, new, [id]/edit
        inquiries/
    admin/                        UI 4
  components/
    ui/                           shadcn (generated, don't hand-edit except card → surface)
    broker/                       auth-form, broker-nav, listing-form, listings-table, status-badge
    site-header.tsx, hero-search.tsx, property-card.tsx
  hooks/use-shortlist.ts          guest shortlist (localStorage)
  lib/catalog.ts                  labels, constants, API types
  lib/api.ts, server.ts, actions.ts  API client, server data + session, server actions
  proxy.ts                        token refresh + /broker gate
  lib/utils.ts                    cn, formatPrice
```

## Theme rules

- Colors only via tokens (`primary`, `muted`, `success`, `warning`, `destructive`, `favorite`, `scrim`, `on-scrim`); no raw Tailwind palette colors.
- Card-like boxes use `surface` (+ `surface-interactive` if clickable). `Card` already does.
- Shadows: `shadow-card`, `shadow-card-hover`, `shadow-float`. Radius: `rounded-xl` for surfaces, `rounded-lg` for controls.
