import { discountPercent } from "@volt/shared";
import type { TxClient } from "./prisma.js";

/**
 * Product-ийн denormalize хийсэн талбаруудыг (minPrice, maxDiscount, totalStock)
 * variant-уудаас дахин тооцоолно. Variant, нөөц, үнэ өөрчлөгдөх бүрт дуудна.
 */
export async function recomputeProductAggregates(tx: TxClient, productId: string) {
  const variants = await tx.productVariant.findMany({
    where: { productId, isActive: true },
    select: { price: true, salePrice: true, stock: true },
  });

  const effective = variants.map((v) => v.salePrice ?? v.price);
  await tx.product.update({
    where: { id: productId },
    data: {
      minPrice: effective.length ? Math.min(...effective) : 0,
      maxDiscount: variants.reduce((m, v) => Math.max(m, discountPercent(v.price, v.salePrice)), 0),
      totalStock: variants.reduce((sum, v) => sum + Math.max(0, v.stock), 0),
    },
  });
}

/** Батлагдсан сэтгэгдлүүдээс дундаж үнэлгээ, тоог дахин тооцоолно */
export async function recomputeProductRating(tx: TxClient, productId: string) {
  const agg = await tx.review.aggregate({
    where: { productId, status: "APPROVED" },
    _avg: { rating: true },
    _count: { _all: true },
  });
  await tx.product.update({
    where: { id: productId },
    data: {
      avgRating: Math.round((agg._avg.rating ?? 0) * 10) / 10,
      reviewCount: agg._count._all,
    },
  });
}
