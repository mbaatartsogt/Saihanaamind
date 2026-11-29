import { discountPercent, type ProductCard, type SpecGroup, type StockStatus, type VariantDto } from "@volt/shared";
import type { Prisma } from "../../generated/prisma/client.js";

const NEW_PRODUCT_DAYS = 45;

/** Карт харуулахад шаардлагатай талбарууд (нэг query-д) */
export const productCardSelect = {
  id: true,
  slug: true,
  name: true,
  avgRating: true,
  reviewCount: true,
  isFeatured: true,
  createdAt: true,
  brand: { select: { id: true, name: true, slug: true, logoUrl: true } },
  category: { select: { id: true, name: true, slug: true } },
  images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true, alt: true, color: true } },
  variants: {
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: { id: true, price: true, salePrice: true, stock: true, color: true, colorHex: true },
  },
} satisfies Prisma.ProductSelect;

export type ProductCardRow = Prisma.ProductGetPayload<{ select: typeof productCardSelect }>;

export function toProductCard(p: ProductCardRow): ProductCard {
  // Хамгийн хямд variant-ийн үнийг картанд харуулна
  let cheapest: (typeof p.variants)[number] | undefined;
  for (const v of p.variants) {
    if (!cheapest || (v.salePrice ?? v.price) < (cheapest.salePrice ?? cheapest.price)) cheapest = v;
  }
  const price = cheapest ? (cheapest.salePrice ?? cheapest.price) : 0;
  const compareAtPrice = cheapest?.salePrice != null && cheapest.salePrice < cheapest.price ? cheapest.price : null;
  const distinctPrices = new Set(p.variants.map((v) => v.salePrice ?? v.price));

  const colors = new Map<string, string | null>();
  for (const v of p.variants) if (v.color && !colors.has(v.color)) colors.set(v.color, v.colorHex);

  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    category: p.category,
    image: p.images[0] ?? null,
    price,
    compareAtPrice,
    discountPercent: cheapest ? discountPercent(cheapest.price, cheapest.salePrice) : 0,
    hasPriceRange: distinctPrices.size > 1,
    avgRating: p.avgRating,
    reviewCount: p.reviewCount,
    inStock: p.variants.some((v) => v.stock > 0),
    colors: [...colors].map(([name, hex]) => ({ name, hex })),
    isNew: Date.now() - p.createdAt.getTime() < NEW_PRODUCT_DAYS * 24 * 60 * 60 * 1000,
    isFeatured: p.isFeatured,
    quickAdd:
      p.variants.length === 1 && p.variants[0]!.stock > 0
        ? { variantId: p.variants[0]!.id, stock: p.variants[0]!.stock }
        : null,
  };
}

export function stockStatus(stock: number, lowThreshold: number): StockStatus {
  if (stock <= 0) return "out_of_stock";
  if (stock <= lowThreshold) return "low_stock";
  return "in_stock";
}

type VariantRow = {
  id: string;
  sku: string;
  name: string;
  color: string | null;
  colorHex: string | null;
  storage: string | null;
  ram: string | null;
  price: number;
  salePrice: number | null;
  stock: number;
  lowStockThreshold: number;
};

export function toVariantDto(v: VariantRow): VariantDto {
  const onSale = v.salePrice != null && v.salePrice < v.price;
  return {
    id: v.id,
    sku: v.sku,
    name: v.name,
    color: v.color,
    colorHex: v.colorHex,
    storage: v.storage,
    ram: v.ram,
    price: onSale ? v.salePrice! : v.price,
    compareAtPrice: onSale ? v.price : null,
    discountPercent: discountPercent(v.price, v.salePrice),
    // Нөөцийн яг тоог ил гаргахгүй — бага үед л тоог харуулна
    stock: v.stock <= v.lowStockThreshold ? Math.max(0, v.stock) : 99,
    stockStatus: stockStatus(v.stock, v.lowStockThreshold),
  };
}

export function groupSpecs(specs: { group: string; key: string; value: string }[]): SpecGroup[] {
  const groups = new Map<string, SpecGroup>();
  for (const s of specs) {
    let g = groups.get(s.group);
    if (!g) {
      g = { group: s.group, items: [] };
      groups.set(s.group, g);
    }
    g.items.push({ key: s.key, value: s.value });
  }
  return [...groups.values()];
}

/** "128GB" → 128, "1TB" → 1024 — санах ой/RAM-ийг зөв эрэмбэлэхэд */
export function capacityToGb(value: string): number {
  const m = /([\d.]+)\s*(TB|GB|MB)/i.exec(value);
  if (!m) return Number.MAX_SAFE_INTEGER;
  const n = Number(m[1]);
  const unit = m[2]!.toUpperCase();
  return unit === "TB" ? n * 1024 : unit === "MB" ? n / 1024 : n;
}
