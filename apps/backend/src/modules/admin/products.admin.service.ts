import type {
  AdminProductDetail,
  AdminProductListQuery,
  AdminProductParsed,
  AdminProductRow,
  Paginated,
} from "@volt/shared";
import type { Prisma } from "../../generated/prisma/client.js";
import { AppError, conflict, notFound } from "../../lib/errors.js";
import { prisma, type TxClient } from "../../lib/prisma.js";
import { recomputeProductAggregates } from "../../lib/productStats.js";

type ListInput = Required<Pick<AdminProductListQuery, "status" | "sort">> &
  Omit<AdminProductListQuery, "status" | "sort" | "page" | "limit"> & { page: number; limit: number };

const lowStockVariant = {
  isActive: true,
  stock: { lte: prisma.productVariant.fields.lowStockThreshold },
} satisfies Prisma.ProductVariantWhereInput;

const SORTS: Record<ListInput["sort"], Prisma.ProductOrderByWithRelationInput[]> = {
  updated: [{ updatedAt: "desc" }, { id: "asc" }],
  name: [{ name: "asc" }, { id: "asc" }],
  stock: [{ totalStock: "asc" }, { id: "asc" }],
  sold: [{ soldCount: "desc" }, { id: "asc" }],
  price: [{ minPrice: "desc" }, { id: "asc" }],
};

export async function listProducts(query: ListInput): Promise<Paginated<AdminProductRow>> {
  const where: Prisma.ProductWhereInput = {};
  if (query.categoryId) {
    // Эх ангилал сонгосон бол дэд ангиллуудын барааг ч оруулна
    const children = await prisma.category.findMany({ where: { parentId: query.categoryId }, select: { id: true } });
    where.categoryId = { in: [query.categoryId, ...children.map((c) => c.id)] };
  }
  if (query.brandId) where.brandId = query.brandId;
  if (query.status === "active") where.isActive = true;
  if (query.status === "inactive") where.isActive = false;
  if (query.status === "low") where.variants = { some: lowStockVariant };
  if (query.status === "out") where.totalStock = 0;
  if (query.q) {
    where.OR = [
      { name: { contains: query.q, mode: "insensitive" } },
      { slug: { contains: query.q.toLowerCase() } },
      { variants: { some: { sku: { contains: query.q.toUpperCase() } } } },
    ];
  }

  const [rows, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: SORTS[query.sort],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      select: {
        id: true,
        name: true,
        slug: true,
        minPrice: true,
        maxDiscount: true,
        totalStock: true,
        soldCount: true,
        isActive: true,
        isFeatured: true,
        updatedAt: true,
        category: { select: { name: true } },
        brand: { select: { name: true } },
        images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } },
        _count: { select: { variants: true } },
      },
    }),
    prisma.product.count({ where }),
  ]);

  // Бага нөөцтэй хувилбарын тоо (бараа бүрээр)
  const lowGroups = rows.length
    ? await prisma.productVariant.groupBy({
        by: ["productId"],
        where: { productId: { in: rows.map((r) => r.id) }, ...lowStockVariant },
        _count: { _all: true },
      })
    : [];
  const lowOf = new Map(lowGroups.map((g) => [g.productId, g._count._all]));

  return {
    items: rows.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      imageUrl: p.images[0]?.url ?? null,
      category: p.category.name,
      brand: p.brand.name,
      minPrice: p.minPrice,
      maxDiscount: p.maxDiscount,
      totalStock: p.totalStock,
      variantCount: p._count.variants,
      lowStockCount: lowOf.get(p.id) ?? 0,
      soldCount: p.soldCount,
      isActive: p.isActive,
      isFeatured: p.isFeatured,
      updatedAt: p.updatedAt.toISOString(),
    })),
    page: query.page,
    limit: query.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.limit)),
  };
}

export async function getProduct(id: string): Promise<AdminProductDetail> {
  const p = await prisma.product.findUnique({
    where: { id },
    include: {
      variants: { orderBy: { sortOrder: "asc" } },
      images: { orderBy: { sortOrder: "asc" } },
      specs: { orderBy: { sortOrder: "asc" } },
      _count: { select: { orderItems: true } },
    },
  });
  if (!p) throw notFound("Бараа олдсонгүй");
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    shortDescription: p.shortDescription,
    description: p.description,
    categoryId: p.categoryId,
    brandId: p.brandId,
    isActive: p.isActive,
    isFeatured: p.isFeatured,
    keywords: p.keywords,
    metaTitle: p.metaTitle,
    metaDescription: p.metaDescription,
    variants: p.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      name: v.name,
      color: v.color,
      colorHex: v.colorHex,
      storage: v.storage,
      ram: v.ram,
      price: v.price,
      salePrice: v.salePrice,
      stock: v.stock,
      lowStockThreshold: v.lowStockThreshold,
      isActive: v.isActive,
    })),
    images: p.images.map((i) => ({ url: i.url, alt: i.alt, color: i.color })),
    specs: p.specs.map((s) => ({ group: s.group, key: s.key, value: s.value })),
    soldCount: p.soldCount,
    orderCount: p._count.orderItems,
  };
}

/** Slug, SKU давхцлыг талбар тус бүрийн алдаагаар буцаана (form дээр харуулна) */
async function assertUnique(input: AdminProductParsed, productId?: string) {
  const details: Record<string, string[]> = {};
  const slugOwner = await prisma.product.findUnique({ where: { slug: input.slug }, select: { id: true } });
  if (slugOwner && slugOwner.id !== productId) details.slug = ["Энэ slug өөр бараанд ашиглагдсан байна"];

  const skus = await prisma.productVariant.findMany({
    where: { sku: { in: input.variants.map((v) => v.sku) } },
    select: { id: true, sku: true, productId: true },
  });
  for (const s of skus) {
    if (s.productId === productId) continue;
    const i = input.variants.findIndex((v) => v.sku === s.sku);
    details[`variants.${i}.sku`] = ["Энэ SKU өөр бараанд ашиглагдсан байна"];
  }

  const [category, brand] = await Promise.all([
    prisma.category.findUnique({ where: { id: input.categoryId }, select: { id: true } }),
    prisma.brand.findUnique({ where: { id: input.brandId }, select: { id: true } }),
  ]);
  if (!category) details.categoryId = ["Ангилал олдсонгүй"];
  if (!brand) details.brandId = ["Брэнд олдсонгүй"];

  if (Object.keys(details).length) {
    throw new AppError(422, Object.values(details)[0]![0]!, "VALIDATION_ERROR", details);
  }
}

const productFields = (input: AdminProductParsed) => ({
  name: input.name,
  slug: input.slug,
  shortDescription: input.shortDescription,
  description: input.description,
  categoryId: input.categoryId,
  brandId: input.brandId,
  isActive: input.isActive,
  isFeatured: input.isFeatured,
  keywords: input.keywords,
  metaTitle: input.metaTitle,
  metaDescription: input.metaDescription,
});

const variantFields = (v: AdminProductParsed["variants"][number], sortOrder: number) => ({
  sku: v.sku,
  name: v.name,
  color: v.color,
  colorHex: v.colorHex,
  storage: v.storage,
  ram: v.ram,
  price: v.price,
  salePrice: v.salePrice,
  stock: v.stock,
  lowStockThreshold: v.lowStockThreshold,
  isActive: v.isActive,
  sortOrder,
});

async function replaceMedia(tx: TxClient, productId: string, input: AdminProductParsed) {
  await tx.productImage.deleteMany({ where: { productId } });
  await tx.productSpec.deleteMany({ where: { productId } });
  if (input.images.length) {
    await tx.productImage.createMany({
      data: input.images.map((img, i) => ({
        productId,
        url: img.url,
        alt: img.alt || input.name,
        color: img.color,
        sortOrder: i,
      })),
    });
  }
  if (input.specs.length) {
    await tx.productSpec.createMany({
      data: input.specs.map((s, i) => ({ productId, group: s.group, key: s.key, value: s.value, sortOrder: i })),
    });
  }
}

export async function createProduct(input: AdminProductParsed) {
  await assertUnique(input);
  const id = await prisma.$transaction(async (tx) => {
    const p = await tx.product.create({ data: productFields(input), select: { id: true } });
    for (const [i, v] of input.variants.entries()) {
      await tx.productVariant.create({ data: { ...variantFields(v, i), productId: p.id } });
    }
    await replaceMedia(tx, p.id, input);
    await recomputeProductAggregates(tx, p.id);
    return p.id;
  });
  return getProduct(id);
}

export async function updateProduct(id: string, input: AdminProductParsed) {
  const existing = await prisma.product.findUnique({
    where: { id },
    select: { id: true, variants: { select: { id: true } } },
  });
  if (!existing) throw notFound("Бараа олдсонгүй");
  await assertUnique(input, id);

  const ownIds = new Set(existing.variants.map((v) => v.id));
  const keepIds = new Set(input.variants.map((v) => v.id).filter((v): v is string => !!v && ownIds.has(v)));

  await prisma.$transaction(async (tx) => {
    await tx.product.update({ where: { id }, data: productFields(input) });

    // Хасагдсан хувилбарууд: захиалгын түүх snapshot-оор хадгалагдсан тул устгаж болно (сагснаас автоматаар хасагдана)
    const removed = [...ownIds].filter((v) => !keepIds.has(v));
    if (removed.length) await tx.productVariant.deleteMany({ where: { id: { in: removed }, productId: id } });

    // SKU-г хувилбаруудын хооронд солилцоход unique зөрчихгүйн тулд эхлээд түр SKU оноох
    for (const vid of keepIds) {
      await tx.productVariant.update({ where: { id: vid }, data: { sku: `__TMP__${vid}` } });
    }
    for (const [i, v] of input.variants.entries()) {
      if (v.id && keepIds.has(v.id)) {
        const { stock, ...rest } = variantFields(v, i);
        if (v.stockBase === undefined) {
          await tx.productVariant.update({ where: { id: v.id }, data: { ...rest, stock } });
        } else {
          await tx.productVariant.update({ where: { id: v.id }, data: rest });
          const delta = stock - v.stockBase;
          if (delta !== 0) {
            const r = await tx.productVariant.updateMany({
              where: { id: v.id, ...(delta < 0 ? { stock: { gte: -delta } } : {}) },
              data: { stock: { increment: delta } },
            });
            if (r.count === 0) {
              throw new AppError(409, `"${v.name}" хувилбарын нөөц энэ хооронд өөрчлөгдсөн байна. Хуудсаа шинэчилнэ үү.`, "STOCK_CHANGED", {
                [`variants.${i}.stock`]: ["Нөөц өөрчлөгдсөн — хуудсаа шинэчилнэ үү"],
              });
            }
          }
        }
      } else {
        await tx.productVariant.create({ data: { ...variantFields(v, i), productId: id } });
      }
    }
    await replaceMedia(tx, id, input);
    await recomputeProductAggregates(tx, id);
  });
  return getProduct(id);
}

export async function patchProduct(id: string, data: { isActive?: boolean; isFeatured?: boolean }) {
  await prisma.product.update({ where: { id }, data });
}

/** Захиалгад орсон барааг устгахгүй — оронд нь идэвхгүй болгохыг санал болгоно */
export async function deleteProduct(id: string) {
  const p = await prisma.product.findUnique({ where: { id }, select: { _count: { select: { orderItems: true } } } });
  if (!p) throw notFound("Бараа олдсонгүй");
  if (p._count.orderItems > 0) {
    throw conflict(
      `Энэ бараа ${p._count.orderItems} захиалгад орсон тул устгах боломжгүй. Оронд нь "Идэвхгүй" болгоно уу.`,
      "HAS_ORDERS",
    );
  }
  await prisma.product.delete({ where: { id } });
}

/** Нөөц засах: "set" — яг тэр тоо, "add" — нэмэх/хасах (0-ээс доош оруулахгүй) */
export async function adjustStock(variantId: string, mode: "set" | "add", value: number) {
  return prisma.$transaction(async (tx) => {
    const v = await tx.productVariant.findUnique({ where: { id: variantId }, select: { productId: true } });
    if (!v) throw notFound("Хувилбар олдсонгүй");
    if (mode === "set") {
      if (value < 0) throw conflict("Нөөц сөрөг байж болохгүй", "NEGATIVE_STOCK");
      await tx.productVariant.update({ where: { id: variantId }, data: { stock: value } });
    } else {
      const r = await tx.productVariant.updateMany({
        where: { id: variantId, ...(value < 0 ? { stock: { gte: -value } } : {}) },
        data: { stock: { increment: value } },
      });
      if (r.count === 0) throw conflict("Нөөцөөс их тоо хасах боломжгүй", "NEGATIVE_STOCK");
    }
    await recomputeProductAggregates(tx, v.productId);
    return tx.productVariant.findUniqueOrThrow({ where: { id: variantId }, select: { id: true, stock: true } });
  });
}
