import type { TxClient } from "../../lib/prisma.js";
import { recomputeProductAggregates } from "../../lib/productStats.js";

/**
 * Цуцлагдсан / хугацаа дууссан захиалгын нөөцийг буцаана.
 * stockRestored флагаар нэг захиалгын нөөцийг ЗӨВХӨН НЭГ удаа буцаана (давхар дуудлагаас хамгаална).
 */
export async function restoreOrderStock(tx: TxClient, orderId: string) {
  const flagged = await tx.order.updateMany({
    where: { id: orderId, stockRestored: false },
    data: { stockRestored: true },
  });
  if (flagged.count === 0) return;

  const items = await tx.orderItem.findMany({
    where: { orderId, variantId: { not: null } },
    select: { variantId: true, productId: true, quantity: true },
  });
  for (const i of items) {
    await tx.productVariant.update({ where: { id: i.variantId! }, data: { stock: { increment: i.quantity } } });
  }
  for (const productId of new Set(items.map((i) => i.productId).filter((p): p is string => !!p))) {
    await recomputeProductAggregates(tx, productId);
  }
}

/** Купоны ашигласан тоог буцааж хасна */
export async function releaseCoupon(tx: TxClient, couponId: string | null) {
  if (!couponId) return;
  await tx.coupon.updateMany({ where: { id: couponId, usedCount: { gt: 0 } }, data: { usedCount: { decrement: 1 } } });
}
