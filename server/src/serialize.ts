import { publicUrl } from "./db.ts"
import type { Prisma } from "./generated/prisma/client.ts"

// Public owner/broker fields only. phone/email are private: they leave the server only in the "share details" email.
export const publicOwner = { select: { id: true, name: true, accountType: true, agency: true, city: true, avatarPath: true, emailVerified: true } } as const

export const propertyInclude = {
  owner: publicOwner,
  images: { orderBy: { position: "asc" } },
  _count: { select: { inquiries: true } },
} satisfies Prisma.PropertyInclude

type Row = Prisma.PropertyGetPayload<{ include: typeof propertyInclude }>

export const page = (total: number, p: { page: number; pageSize: number }) => ({ total, page: p.page, pages: Math.max(1, Math.ceil(total / p.pageSize)) })
export const skipTake = (p: { page: number; pageSize: number }) => ({ skip: (p.page - 1) * p.pageSize, take: p.pageSize })

export const broker = <T extends { avatarPath: string | null }>({ avatarPath, ...b }: T) => ({ ...b, avatarUrl: avatarPath && publicUrl(avatarPath) })

export function property({ images, _count, owner, price, ...p }: Row) {
  return {
    ...p,
    price: Number(price), // BigInt isn't JSON-serializable; INR stays well under 2^53
    images: images.map((i) => ({ path: i.path, url: publicUrl(i.path) })),
    inquiryCount: _count.inquiries,
    owner: broker(owner),
  }
}
