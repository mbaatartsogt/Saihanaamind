import type { AdminDashboard, AdminLowStockItem, OrderStatus } from "@volt/shared";
import { ORDER_STATUSES } from "@volt/shared";
import { prisma } from "../../lib/prisma.js";
import { Prisma } from "../../generated/prisma/client.js";
import { listOrders } from "./orders.admin.service.js";

/** Борлуулалтад тооцогдох (төлөгдсөн, цуцлагдаагүй) төлөвүүд */
export const REVENUE_STATUSES = ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] as const satisfies readonly OrderStatus[];

const TZ = "Asia/Ulaanbaatar";
const DAY = 24 * 60 * 60 * 1000;

/** Улаанбаатарын цагаар өдрийн эхлэл (UTC+8, зуны цаггүй) */
function ubDayStart(date: Date) {
  const shifted = new Date(date.getTime() + 8 * 60 * 60 * 1000);
  shifted.setUTCHours(0, 0, 0, 0);
  return new Date(shifted.getTime() - 8 * 60 * 60 * 1000);
}

const ubDateKey = (date: Date) => new Date(date.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);

async function revenueBetween(from: Date, to: Date) {
  const agg = await prisma.order.aggregate({
    where: { status: { in: [...REVENUE_STATUSES] }, paidAt: { gte: from, lt: to } },
    _sum: { total: true },
    _count: { _all: true },
  });
  return { revenue: agg._sum.total ?? 0, orders: agg._count._all };
}

const lowStockWhere = {
  isActive: true,
  product: { isActive: true },
  stock: { lte: prisma.productVariant.fields.lowStockThreshold },
} satisfies Prisma.ProductVariantWhereInput;

export async function getLowStock(take = 8): Promise<{ items: AdminLowStockItem[]; total: number }> {
  const where = lowStockWhere;
  const [rows, total] = await Promise.all([
    prisma.productVariant.findMany({
      where,
      orderBy: [{ stock: "asc" }, { updatedAt: "desc" }],
      take,
      select: {
        id: true,
        sku: true,
        name: true,
        stock: true,
        lowStockThreshold: true,
        product: {
          select: { id: true, name: true, images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } } },
        },
      },
    }),
    prisma.productVariant.count({ where }),
  ]);
  return {
    total,
    items: rows.map((v) => ({
      variantId: v.id,
      productId: v.product.id,
      productName: v.product.name,
      variantName: v.name,
      sku: v.sku,
      stock: v.stock,
      threshold: v.lowStockThreshold,
      imageUrl: v.product.images[0]?.url ?? null,
    })),
  };
}

export async function getDashboard(days: number): Promise<AdminDashboard> {
  const now = new Date();
  const from = new Date(ubDayStart(now).getTime() - (days - 1) * DAY);
  const prevFrom = new Date(from.getTime() - days * DAY);

  const [cur, prev, newCustomers, newCustomersPrev, seriesRows, statusGroups, topGroups, lowStock, pendingReviews, attentionOrders, toShip, recent] =
    await Promise.all([
      revenueBetween(from, now),
      revenueBetween(prevFrom, from),
      prisma.user.count({ where: { role: "CUSTOMER", createdAt: { gte: from } } }),
      prisma.user.count({ where: { role: "CUSTOMER", createdAt: { gte: prevFrom, lt: from } } }),
      prisma.$queryRaw<{ d: string; revenue: number; orders: number }[]>`
        SELECT to_char(("paidAt" AT TIME ZONE 'UTC') AT TIME ZONE ${TZ}, 'YYYY-MM-DD') AS d,
               COALESCE(SUM("total"), 0)::int AS revenue,
               COUNT(*)::int AS orders
        FROM "Order"
        WHERE "paidAt" >= ${from}
          AND "status"::text IN (${Prisma.join([...REVENUE_STATUSES])})
        GROUP BY 1
        ORDER BY 1`,
      prisma.order.groupBy({ by: ["status"], where: { createdAt: { gte: from } }, _count: { _all: true } }),
      prisma.orderItem.groupBy({
        by: ["productId", "productName"],
        where: { order: { status: { in: [...REVENUE_STATUSES] }, paidAt: { gte: from } } },
        _sum: { quantity: true, lineTotal: true },
        orderBy: { _sum: { lineTotal: "desc" } },
        take: 6,
      }),
      getLowStock(8),
      prisma.review.count({ where: { status: "PENDING" } }),
      prisma.order.count({ where: { status: "CANCELLED", payments: { some: { status: "PAID" } } } }),
      prisma.order.count({ where: { status: { in: ["PAID", "PROCESSING"] } } }),
      listOrders({ page: 1, limit: 6 }),
    ]);

  // Өдөр бүрийг (борлуулалтгүй өдрийг 0-ээр) бөглөнө
  const byDay = new Map(seriesRows.map((r) => [r.d, r]));
  const series = Array.from({ length: days }, (_, i) => {
    const key = ubDateKey(new Date(from.getTime() + i * DAY));
    const row = byDay.get(key);
    return { date: key, revenue: row?.revenue ?? 0, orders: row?.orders ?? 0 };
  });

  const statusCounts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatus, number>;
  for (const g of statusGroups) statusCounts[g.status] = g._count._all;

  // Топ барааны зураг
  const productIds = topGroups.map((g) => g.productId).filter((id): id is string => !!id);
  const images = await prisma.productImage.findMany({
    where: { productId: { in: productIds } },
    orderBy: { sortOrder: "asc" },
    distinct: ["productId"],
    select: { productId: true, url: true },
  });
  const imageOf = new Map(images.map((i) => [i.productId, i.url]));

  // Ижил бараа өөр нэрээр (нэр өөрчилсөн) хоёр мөр болж болох тул нэгтгэнэ
  const merged = new Map<string, AdminDashboard["topProducts"][number]>();
  for (const g of topGroups) {
    const key = g.productId ?? `name:${g.productName}`;
    const prevRow = merged.get(key);
    merged.set(key, {
      productId: g.productId,
      name: prevRow?.name ?? g.productName,
      quantity: (prevRow?.quantity ?? 0) + (g._sum.quantity ?? 0),
      revenue: (prevRow?.revenue ?? 0) + (g._sum.lineTotal ?? 0),
      imageUrl: g.productId ? (imageOf.get(g.productId) ?? null) : null,
    });
  }

  return {
    days,
    kpis: {
      revenue: cur.revenue,
      revenuePrev: prev.revenue,
      orders: cur.orders,
      ordersPrev: prev.orders,
      avgOrder: cur.orders ? Math.round(cur.revenue / cur.orders) : 0,
      newCustomers,
      newCustomersPrev,
    },
    series,
    statusCounts,
    topProducts: [...merged.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5),
    lowStock: lowStock.items,
    lowStockTotal: lowStock.total,
    pendingReviews,
    attentionOrders,
    toShip,
    recentOrders: recent.items,
  };
}
