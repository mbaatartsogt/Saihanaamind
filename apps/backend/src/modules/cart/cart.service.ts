import { MAX_CART_LINES, MAX_QTY_PER_ITEM, type CartView } from "@volt/shared";
import { badRequest, conflict, notFound } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { priceCart, type LineInput, type PriceOptions } from "../pricing/pricing.service.js";

async function cartIdFor(userId: string): Promise<string> {
  const cart = await prisma.cart.upsert({
    where: { userId },
    update: {},
    create: { userId },
    select: { id: true },
  });
  return cart.id;
}

async function loadLines(userId: string): Promise<LineInput[]> {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    select: { items: { orderBy: { createdAt: "asc" }, select: { variantId: true, quantity: true } } },
  });
  return cart?.items ?? [];
}

export async function getCart(userId: string, opts: Omit<PriceOptions, "userId"> = {}): Promise<CartView> {
  return priceCart(await loadLines(userId), { ...opts, userId });
}

/** Сагсанд нэмэх боломжтой эсэхийг шалгаад дээд тоог буцаана */
async function sellableVariant(variantId: string) {
  const v = await prisma.productVariant.findUnique({
    where: { id: variantId },
    select: { id: true, stock: true, isActive: true, product: { select: { isActive: true } } },
  });
  if (!v || !v.isActive || !v.product.isActive) throw notFound("Бараа олдсонгүй эсвэл худалдаанаас гарсан байна");
  if (v.stock <= 0) throw conflict("Уучлаарай, энэ бараа дууссан байна", "OUT_OF_STOCK");
  return { ...v, max: Math.min(v.stock, MAX_QTY_PER_ITEM) };
}

function limitError(max: number) {
  return max < MAX_QTY_PER_ITEM
    ? conflict(`Нөөцөд зөвхөн ${max} ширхэг байна`, "INSUFFICIENT_STOCK")
    : conflict(`Нэг бараанаас хамгийн ихдээ ${MAX_QTY_PER_ITEM} ширхэг авах боломжтой`, "QTY_LIMIT");
}

export async function addItem(userId: string, variantId: string, quantity: number): Promise<CartView> {
  const v = await sellableVariant(variantId);
  const cartId = await cartIdFor(userId);

  await prisma.$transaction(async (tx) => {
    const existing = await tx.cartItem.findUnique({
      where: { cartId_variantId: { cartId, variantId } },
      select: { quantity: true },
    });
    if (!existing) {
      const lines = await tx.cartItem.count({ where: { cartId } });
      if (lines >= MAX_CART_LINES) throw badRequest(`Сагсанд хамгийн ихдээ ${MAX_CART_LINES} төрлийн бараа байна`);
    }
    const next = (existing?.quantity ?? 0) + quantity;
    if (next > v.max) throw limitError(v.max);

    await tx.cartItem.upsert({
      where: { cartId_variantId: { cartId, variantId } },
      update: { quantity: next },
      create: { cartId, variantId, quantity: next },
    });
  });

  return getCart(userId);
}

export async function updateItem(userId: string, variantId: string, quantity: number): Promise<CartView> {
  const cartId = await cartIdFor(userId);
  const item = await prisma.cartItem.findUnique({ where: { cartId_variantId: { cartId, variantId } }, select: { id: true } });
  if (!item) throw notFound("Сагсанд ийм бараа алга");

  const v = await sellableVariant(variantId);
  if (quantity > v.max) throw limitError(v.max);

  await prisma.cartItem.update({ where: { id: item.id }, data: { quantity } });
  return getCart(userId);
}

export async function removeItem(userId: string, variantId: string): Promise<CartView> {
  const cartId = await cartIdFor(userId);
  await prisma.cartItem.deleteMany({ where: { cartId, variantId } });
  return getCart(userId);
}

export async function clear(userId: string): Promise<CartView> {
  const cartId = await cartIdFor(userId);
  await prisma.cartItem.deleteMany({ where: { cartId } });
  return getCart(userId);
}

/**
 * Зочны сагсыг (localStorage) серверийн сагс руу нэгтгэнэ.
 * Ижил бараа байвал тоог нэмж, нөөц болон дээд хязгаараар таслана.
 * Худалдаанаас гарсан/дууссан барааг алгасна.
 */
export async function merge(userId: string, guestItems: LineInput[]): Promise<CartView> {
  if (guestItems.length === 0) return getCart(userId);
  const cartId = await cartIdFor(userId);

  await prisma.$transaction(async (tx) => {
    const [existing, variants] = await Promise.all([
      tx.cartItem.findMany({ where: { cartId }, select: { variantId: true, quantity: true } }),
      tx.productVariant.findMany({
        where: { id: { in: guestItems.map((i) => i.variantId) }, isActive: true, product: { isActive: true }, stock: { gt: 0 } },
        select: { id: true, stock: true },
      }),
    ]);
    const current = new Map(existing.map((e) => [e.variantId, e.quantity]));
    const stockOf = new Map(variants.map((v) => [v.id, v.stock]));
    let lineCount = current.size;

    for (const { variantId, quantity } of guestItems) {
      const stock = stockOf.get(variantId);
      if (stock === undefined) continue;
      const had = current.get(variantId);
      if (had === undefined && lineCount >= MAX_CART_LINES) continue;

      const next = Math.min((had ?? 0) + quantity, stock, MAX_QTY_PER_ITEM);
      await tx.cartItem.upsert({
        where: { cartId_variantId: { cartId, variantId } },
        update: { quantity: next },
        create: { cartId, variantId, quantity: next },
      });
      if (had === undefined) lineCount++;
      current.set(variantId, next);
    }
  });

  return getCart(userId);
}
