/**
 * Үнийн тооцоолол — ЗӨВХӨН энд. Frontend-ээс ирсэн үнэд хэзээ ч итгэхгүй.
 * Сагс, checkout, захиалга үүсгэх (3-р үе шат) бүгд энэ модулийг ашиглана.
 */
import {
  formatMNT,
  MAX_QTY_PER_ITEM,
  UB_CITY,
  type CartCoupon,
  type CartLine,
  type CartView,
} from "@volt/shared";
import { env } from "../../config/env.js";
import type { Coupon } from "../../generated/prisma/client.js";
import { prisma, type TxClient } from "../../lib/prisma.js";

type Db = typeof prisma | TxClient;

export interface LineInput {
  variantId: string;
  quantity: number;
}

export interface PriceOptions {
  couponCode?: string;
  city?: string;
  userId?: string;
}

/** Ижил variant давхардсан бол нийлүүлнэ, эрэмбийг хадгална */
export function normalizeLines(lines: LineInput[]): LineInput[] {
  const map = new Map<string, number>();
  for (const l of lines) map.set(l.variantId, (map.get(l.variantId) ?? 0) + l.quantity);
  return [...map].map(([variantId, quantity]) => ({ variantId, quantity }));
}

export function computeShipping(city: string | undefined, amountAfterDiscount: number, hasItems: boolean) {
  if (!hasItems) return 0;
  if (amountAfterDiscount >= env.FREE_SHIPPING_THRESHOLD) return 0;
  return !city || city === UB_CITY ? env.SHIPPING_UB_FEE : env.SHIPPING_PROVINCE_FEE;
}

export type CouponResult = { ok: true; coupon: Coupon; discount: number } | { ok: false; error: string };

export async function evaluateCoupon(
  code: string,
  subtotal: number,
  userId: string | undefined,
  db: Db = prisma,
): Promise<CouponResult> {
  const coupon = await db.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
  const now = new Date();

  if (!coupon || !coupon.isActive) return { ok: false, error: "Купон код буруу байна" };
  if (coupon.startsAt && coupon.startsAt > now) return { ok: false, error: "Купон хараахан идэвхжээгүй байна" };
  if (coupon.expiresAt && coupon.expiresAt <= now) return { ok: false, error: "Купоны хугацаа дууссан байна" };
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return { ok: false, error: "Купоны ашиглах эрх дууссан байна" };
  }
  if (subtotal < coupon.minOrderAmount) {
    return {
      ok: false,
      error: `Энэ купоныг ${formatMNT(coupon.minOrderAmount)}-өөс дээш захиалгад ашиглана`,
    };
  }
  if (userId && coupon.perUserLimit !== null) {
    const used = await db.order.count({
      where: { userId, couponId: coupon.id, status: { not: "CANCELLED" } },
    });
    if (used >= coupon.perUserLimit) return { ok: false, error: "Та энэ купоныг ашигласан байна" };
  }

  let discount =
    coupon.type === "PERCENT" ? Math.floor((subtotal * Math.min(coupon.value, 100)) / 100) : coupon.value;
  if (coupon.type === "PERCENT" && coupon.maxDiscount !== null) discount = Math.min(discount, coupon.maxDiscount);
  discount = Math.max(0, Math.min(discount, subtotal));

  return { ok: true, coupon, discount };
}

/** Сагсны мөр бүрийн үнэ, нөөц, асуудлыг тооцоолж CartView буцаана */
export async function priceCart(rawLines: LineInput[], opts: PriceOptions = {}, db: Db = prisma): Promise<CartView> {
  const lines = normalizeLines(rawLines);

  const variants = await db.productVariant.findMany({
    where: { id: { in: lines.map((l) => l.variantId) } },
    select: {
      id: true,
      name: true,
      color: true,
      colorHex: true,
      storage: true,
      price: true,
      salePrice: true,
      stock: true,
      isActive: true,
      product: {
        select: {
          id: true,
          slug: true,
          name: true,
          isActive: true,
          images: { orderBy: { sortOrder: "asc" }, select: { url: true, alt: true, color: true } },
        },
      },
    },
  });
  const byId = new Map(variants.map((v) => [v.id, v]));

  const items: CartLine[] = lines.map(({ variantId, quantity }) => {
    const v = byId.get(variantId);
    if (!v) {
      return {
        variantId,
        productId: "",
        slug: "",
        name: "Бараа олдсонгүй",
        variantName: "",
        color: null,
        colorHex: null,
        storage: null,
        image: null,
        unitPrice: 0,
        compareAtPrice: null,
        quantity,
        billableQuantity: 0,
        lineTotal: 0,
        stock: 0,
        maxQuantity: 0,
        issue: "UNAVAILABLE",
      };
    }

    const onSale = v.salePrice !== null && v.salePrice < v.price;
    const unitPrice = onSale ? v.salePrice! : v.price;
    const available = v.isActive && v.product.isActive;
    const stock = Math.max(0, v.stock);
    const maxQuantity = available ? Math.min(stock, MAX_QTY_PER_ITEM) : 0;

    let issue: CartLine["issue"] = null;
    let billable = quantity;
    if (!available) {
      issue = "UNAVAILABLE";
      billable = 0;
    } else if (stock === 0) {
      issue = "OUT_OF_STOCK";
      billable = 0;
    } else if (quantity > maxQuantity) {
      issue = "QTY_REDUCED";
      billable = maxQuantity;
    }

    const image = v.product.images.find((i) => i.color && i.color === v.color) ?? v.product.images[0] ?? null;

    return {
      variantId,
      productId: v.product.id,
      slug: v.product.slug,
      name: v.product.name,
      variantName: v.name,
      color: v.color,
      colorHex: v.colorHex,
      storage: v.storage,
      image: image ? { url: image.url, alt: image.alt } : null,
      unitPrice,
      compareAtPrice: onSale ? v.price : null,
      quantity,
      billableQuantity: billable,
      lineTotal: unitPrice * billable,
      stock: Math.min(stock, 99),
      maxQuantity,
      issue,
    };
  });

  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  const itemCount = items.reduce((s, i) => s + i.billableQuantity, 0);

  let coupon: CartCoupon | null = null;
  let couponError: string | null = null;
  let discount = 0;
  if (opts.couponCode) {
    if (subtotal === 0) {
      couponError = "Сагс хоосон байна";
    } else {
      const result = await evaluateCoupon(opts.couponCode, subtotal, opts.userId, db);
      if (result.ok) {
        discount = result.discount;
        coupon = { code: result.coupon.code, description: result.coupon.description, discount };
      } else {
        couponError = result.error;
      }
    }
  }

  const afterDiscount = subtotal - discount;
  const shippingFee = computeShipping(opts.city, afterDiscount, itemCount > 0);

  return {
    items,
    itemCount,
    subtotal,
    discount,
    shippingFee,
    shippingEstimated: !opts.city,
    freeShippingThreshold: env.FREE_SHIPPING_THRESHOLD,
    remainingForFreeShipping: itemCount > 0 ? Math.max(0, env.FREE_SHIPPING_THRESHOLD - afterDiscount) : env.FREE_SHIPPING_THRESHOLD,
    total: afterDiscount + shippingFee,
    coupon,
    couponError,
    canCheckout: items.length > 0 && items.every((i) => i.issue === null),
  };
}
