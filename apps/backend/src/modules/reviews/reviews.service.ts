import type { ReviewListResponse } from "@volt/shared";
import type { Prisma } from "../../generated/prisma/client.js";
import { conflict, notFound } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";

const SORTS: Record<"newest" | "highest" | "lowest", Prisma.ReviewOrderByWithRelationInput[]> = {
  newest: [{ createdAt: "desc" }],
  highest: [{ rating: "desc" }, { createdAt: "desc" }],
  lowest: [{ rating: "asc" }, { createdAt: "desc" }],
};

/** "Бат-Эрдэнэ Ганболд" → "Бат-Эрдэнэ Г." (бүтэн нэрийг ил гаргахгүй) */
function displayName(name: string) {
  const [first, second] = name.trim().split(/\s+/);
  return second ? `${first} ${second[0]}.` : (first ?? "Хэрэглэгч");
}

async function findProductId(slug: string) {
  const product = await prisma.product.findFirst({ where: { slug, isActive: true }, select: { id: true } });
  if (!product) throw notFound("Бараа олдсонгүй");
  return product.id;
}

export async function listReviews(
  slug: string,
  q: { sort: "newest" | "highest" | "lowest"; page: number; limit: number },
): Promise<ReviewListResponse> {
  const productId = await findProductId(slug);
  const where = { productId, status: "APPROVED" as const };

  const [rows, total, groups] = await Promise.all([
    prisma.review.findMany({
      where,
      orderBy: SORTS[q.sort],
      skip: (q.page - 1) * q.limit,
      take: q.limit,
      select: {
        id: true,
        rating: true,
        title: true,
        comment: true,
        isVerifiedPurchase: true,
        createdAt: true,
        user: { select: { name: true } },
      },
    }),
    prisma.review.count({ where }),
    prisma.review.groupBy({ by: ["rating"], where, _count: { _all: true } }),
  ]);

  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } as Record<1 | 2 | 3 | 4 | 5, number>;
  let sum = 0;
  for (const g of groups) {
    const r = Math.min(5, Math.max(1, g.rating)) as 1 | 2 | 3 | 4 | 5;
    distribution[r] += g._count._all;
    sum += g.rating * g._count._all;
  }

  return {
    items: rows.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      author: displayName(r.user.name),
      isVerifiedPurchase: r.isVerifiedPurchase,
      createdAt: r.createdAt.toISOString(),
    })),
    page: q.page,
    limit: q.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / q.limit)),
    summary: { average: total ? Math.round((sum / total) * 10) / 10 : 0, count: total, distribution },
  };
}

/** Сэтгэгдэл админ батлах хүртэл (PENDING) нийтлэгдэхгүй */
export async function createReview(
  userId: string,
  slug: string,
  input: { rating: number; title?: string; comment: string },
) {
  const productId = await findProductId(slug);

  const existing = await prisma.review.findUnique({
    where: { productId_userId: { productId, userId } },
    select: { id: true },
  });
  if (existing) throw conflict("Та энэ бараанд сэтгэгдэл үлдээсэн байна", "REVIEW_EXISTS");

  const purchased = await prisma.orderItem.findFirst({
    where: {
      productId,
      order: { userId, status: { in: ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] } },
    },
    select: { id: true },
  });

  const review = await prisma.review.create({
    data: {
      productId,
      userId,
      rating: input.rating,
      title: input.title ?? null,
      comment: input.comment,
      isVerifiedPurchase: Boolean(purchased),
    },
    select: { id: true, rating: true, status: true, createdAt: true },
  });

  return {
    review: { ...review, createdAt: review.createdAt.toISOString() },
    message: "Баярлалаа! Таны сэтгэгдэл хянагдсаны дараа нийтлэгдэнэ.",
  };
}
