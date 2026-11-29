import type {
  BannerDto,
  CategoryNode,
  CompareResponse,
  FacetOption,
  HomeResponse,
  ProductDetail,
  ProductFacets,
  ProductListResponse,
  ProductSort,
  SuggestResponse,
} from "@volt/shared";
import type { SpotlightBrand } from "@volt/shared";
import { spotlightBrands } from "../../config/env.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { notFound } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { capacityToGb, groupSpecs, productCardSelect, toProductCard, toVariantDto } from "./mappers.js";

export interface ListQuery {
  q?: string;
  category?: string;
  brand?: string[];
  minPrice?: number;
  maxPrice?: number;
  ram?: string[];
  storage?: string[];
  color?: string[];
  inStock?: boolean;
  onSale?: boolean;
  featured?: boolean;
  sort: ProductSort;
  page: number;
  limit: number;
}

const ORDER_BY: Record<ProductSort, Prisma.ProductOrderByWithRelationInput[]> = {
  newest: [{ createdAt: "desc" }, { id: "asc" }],
  popular: [{ soldCount: "desc" }, { reviewCount: "desc" }, { id: "asc" }],
  price_asc: [{ minPrice: "asc" }, { id: "asc" }],
  price_desc: [{ minPrice: "desc" }, { id: "asc" }],
  rating: [{ avgRating: "desc" }, { reviewCount: "desc" }, { id: "asc" }],
  discount: [{ maxDiscount: "desc" }, { soldCount: "desc" }, { id: "asc" }],
};

/** Хайлт: үг бүр нэр, түлхүүр үг, брэнд, ангиллын аль нэгэнд таарах ёстой */
function searchWhere(q: string | undefined): Prisma.ProductWhereInput {
  if (!q) return {};
  const tokens = q
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 0)
    .slice(0, 6);
  return {
    AND: tokens.map((t) => ({
      OR: [
        { name: { contains: t, mode: "insensitive" as const } },
        { keywords: { contains: t } },
        { brand: { name: { contains: t, mode: "insensitive" as const } } },
        { category: { name: { contains: t, mode: "insensitive" as const } } },
      ],
    })),
  };
}

async function resolveCategory(slug: string | undefined) {
  if (!slug) return null;
  const category = await prisma.category.findFirst({
    where: { slug, isActive: true },
    include: {
      parent: { select: { id: true, name: true, slug: true } },
      children: { where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true, slug: true } },
    },
  });
  if (!category) throw notFound("Ангилал олдсонгүй");
  return category;
}

function sortOptions(options: FacetOption[], kind: "capacity" | "count") {
  return options.sort((a, b) =>
    kind === "capacity" ? capacityToGb(a.value) - capacityToGb(b.value) : b.count - a.count || a.label.localeCompare(b.label),
  );
}

async function buildFacets(baseWhere: Prisma.ProductWhereInput): Promise<ProductFacets> {
  const [brandGroups, variants, priceAgg] = await Promise.all([
    prisma.product.groupBy({ by: ["brandId"], where: baseWhere, _count: { _all: true } }),
    prisma.productVariant.findMany({
      where: { isActive: true, product: baseWhere },
      select: { productId: true, ram: true, storage: true, color: true, colorHex: true },
    }),
    prisma.product.aggregate({ where: baseWhere, _min: { minPrice: true }, _max: { minPrice: true } }),
  ]);

  const brands = await prisma.brand.findMany({
    where: { id: { in: brandGroups.map((b) => b.brandId) } },
    select: { id: true, name: true, slug: true },
  });
  const brandCount = new Map(brandGroups.map((b) => [b.brandId, b._count._all]));

  // Variant-ын шинжээр БАРААНЫ тоог (variant-ын биш) тоолно
  const collect = (pick: (v: (typeof variants)[number]) => string | null) => {
    const map = new Map<string, { products: Set<string>; hex: string | null }>();
    for (const v of variants) {
      const value = pick(v);
      if (!value) continue;
      const entry = map.get(value) ?? { products: new Set(), hex: v.colorHex };
      entry.products.add(v.productId);
      map.set(value, entry);
    }
    return [...map].map(([value, e]) => ({ value, label: value, count: e.products.size, hex: e.hex }));
  };

  return {
    brands: sortOptions(
      brands.map((b) => ({ value: b.slug, label: b.name, count: brandCount.get(b.id) ?? 0 })),
      "count",
    ),
    ram: sortOptions(collect((v) => v.ram).map(({ hex: _hex, ...o }) => o), "capacity"),
    storage: sortOptions(collect((v) => v.storage).map(({ hex: _hex, ...o }) => o), "capacity"),
    colors: sortOptions(collect((v) => v.color), "count"),
    price: { min: priceAgg._min.minPrice ?? 0, max: priceAgg._max.minPrice ?? 0 },
  };
}

export async function listProducts(query: ListQuery): Promise<ProductListResponse> {
  const category = await resolveCategory(query.category);
  const categoryIds = category ? [category.id, ...category.children.map((c) => c.id)] : undefined;

  // Facet-уудыг зөвхөн ангилал + хайлтаар хязгаарлана (бусад шүүлтээс хамаарахгүй)
  const baseWhere: Prisma.ProductWhereInput = {
    isActive: true,
    ...(categoryIds ? { categoryId: { in: categoryIds } } : {}),
    ...searchWhere(query.q),
  };

  const variantFilter: Prisma.ProductVariantWhereInput = {
    isActive: true,
    ...(query.ram ? { ram: { in: query.ram } } : {}),
    ...(query.storage ? { storage: { in: query.storage } } : {}),
    ...(query.color ? { color: { in: query.color } } : {}),
    ...(query.inStock ? { stock: { gt: 0 } } : {}),
  };
  const hasVariantFilter = Boolean(query.ram || query.storage || query.color || query.inStock);

  const where: Prisma.ProductWhereInput = {
    ...baseWhere,
    ...(query.brand ? { brand: { slug: { in: query.brand } } } : {}),
    ...(query.minPrice !== undefined || query.maxPrice !== undefined
      ? { minPrice: { gte: query.minPrice, lte: query.maxPrice } }
      : {}),
    ...(query.onSale ? { maxDiscount: { gt: 0 } } : {}),
    ...(query.featured ? { isFeatured: true } : {}),
    ...(hasVariantFilter ? { variants: { some: variantFilter } } : {}),
  };

  const [total, rows, facets] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy: ORDER_BY[query.sort],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      select: productCardSelect,
    }),
    buildFacets(baseWhere),
  ]);

  return {
    items: rows.map(toProductCard),
    page: query.page,
    limit: query.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.limit)),
    facets,
    category: category
      ? {
          id: category.id,
          name: category.name,
          slug: category.slug,
          description: category.description,
          parent: category.parent,
          children: category.children,
        }
      : null,
  };
}

export async function suggest(q: string): Promise<SuggestResponse> {
  const [products, categories, brands] = await Promise.all([
    prisma.product.findMany({
      where: { isActive: true, ...searchWhere(q) },
      orderBy: [{ soldCount: "desc" }, { createdAt: "desc" }],
      take: 6,
      select: productCardSelect,
    }),
    prisma.category.findMany({
      where: { isActive: true, name: { contains: q, mode: "insensitive" } },
      take: 3,
      select: { id: true, name: true, slug: true },
    }),
    prisma.brand.findMany({
      where: { isActive: true, name: { contains: q, mode: "insensitive" } },
      take: 3,
      select: { id: true, name: true, slug: true, logoUrl: true },
    }),
  ]);

  return {
    products: products.map((p) => {
      const c = toProductCard(p);
      return { id: c.id, slug: c.slug, name: c.name, image: c.image, price: c.price, compareAtPrice: c.compareAtPrice, brand: c.brand };
    }),
    categories,
    brands,
  };
}

const detailInclude = {
  ...productCardSelect,
  description: true,
  shortDescription: true,
  metaTitle: true,
  metaDescription: true,
  category: { select: { id: true, name: true, slug: true, parent: { select: { id: true, name: true, slug: true } } } },
  images: { orderBy: { sortOrder: "asc" }, select: { url: true, alt: true, color: true } },
  variants: {
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      sku: true,
      name: true,
      color: true,
      colorHex: true,
      storage: true,
      ram: true,
      price: true,
      salePrice: true,
      stock: true,
      lowStockThreshold: true,
    },
  },
  specs: { orderBy: { sortOrder: "asc" }, select: { group: true, key: true, value: true } },
} satisfies Prisma.ProductSelect;

export async function getProduct(slug: string): Promise<ProductDetail> {
  const p = await prisma.product.findFirst({ where: { slug, isActive: true }, select: detailInclude });
  if (!p) throw notFound("Бараа олдсонгүй");

  const card = toProductCard({ ...p, images: p.images.slice(0, 1), category: p.category });
  const breadcrumb = [
    ...(p.category.parent ? [p.category.parent] : []),
    { id: p.category.id, name: p.category.name, slug: p.category.slug },
  ];

  return {
    ...card,
    category: { id: p.category.id, name: p.category.name, slug: p.category.slug },
    description: p.description,
    shortDescription: p.shortDescription,
    images: p.images,
    variants: p.variants.map(toVariantDto),
    specs: groupSpecs(p.specs),
    breadcrumb,
    metaTitle: p.metaTitle,
    metaDescription: p.metaDescription,
  };
}

export async function getRelated(slug: string) {
  const product = await prisma.product.findFirst({
    where: { slug, isActive: true },
    select: { id: true, categoryId: true, brandId: true, minPrice: true },
  });
  if (!product) throw notFound("Бараа олдсонгүй");

  const rows = await prisma.product.findMany({
    where: { isActive: true, categoryId: product.categoryId, id: { not: product.id } },
    orderBy: [{ soldCount: "desc" }, { createdAt: "desc" }],
    take: 16,
    select: { ...productCardSelect, brandId: true, minPrice: true },
  });

  // Ижил брэнд, ойролцоо үнэтэй барааг эхэнд
  const score = (r: (typeof rows)[number]) =>
    (r.brandId === product.brandId ? 0 : 1) + Math.abs(r.minPrice - product.minPrice) / Math.max(product.minPrice, 1);
  return rows
    .sort((a, b) => score(a) - score(b))
    .slice(0, 8)
    .map(toProductCard);
}

export async function compare(ids: string[]): Promise<CompareResponse> {
  const rows = await prisma.product.findMany({
    where: { id: { in: ids }, isActive: true },
    select: detailInclude,
  });
  const ordered = ids.map((id) => rows.find((r) => r.id === id)).filter((r): r is (typeof rows)[number] => !!r);

  const keys: { group: string; key: string }[] = [];
  const seen = new Set<string>();
  for (const p of ordered) {
    for (const s of p.specs) {
      const k = `${s.group}\u0000${s.key}`;
      if (!seen.has(k)) {
        seen.add(k);
        keys.push({ group: s.group, key: s.key });
      }
    }
  }

  return {
    products: ordered.map((p) => ({
      ...toProductCard({ ...p, images: p.images.slice(0, 1) }),
      variants: p.variants.map(toVariantDto),
    })),
    rows: keys.map(({ group, key }) => ({
      group,
      key,
      values: ordered.map((p) => p.specs.find((s) => s.group === group && s.key === key)?.value ?? null),
    })),
  };
}

export async function getCategoryTree(): Promise<CategoryNode[]> {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      imageUrl: true,
      icon: true,
      parentId: true,
      _count: { select: { products: { where: { isActive: true } } } },
    },
  });

  const nodes = new Map<string, CategoryNode & { parentId: string | null }>();
  for (const c of categories) {
    nodes.set(c.id, {
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      imageUrl: c.imageUrl,
      icon: c.icon,
      productCount: c._count.products,
      children: [],
      parentId: c.parentId,
    });
  }
  const roots: CategoryNode[] = [];
  for (const node of nodes.values()) {
    const parent = node.parentId ? nodes.get(node.parentId) : undefined;
    if (parent) parent.children.push(node);
    else roots.push(node);
  }
  // Эцэг ангиллын тоонд дэд ангиллын барааг нэмнэ
  for (const root of roots) root.productCount += root.children.reduce((s, c) => s + c.productCount, 0);

  const strip = ({ parentId: _p, children, ...rest }: CategoryNode & { parentId?: string | null }): CategoryNode => ({
    ...rest,
    children: children.map((c) => strip(c)),
  });
  return roots.map((r) => strip(r));
}

export async function getBrands() {
  const brands = await prisma.brand.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      logoUrl: true,
      _count: { select: { products: { where: { isActive: true } } } },
    },
  });
  return brands
    .map(({ _count, ...b }) => ({ ...b, productCount: _count.products }))
    .filter((b) => b.productCount > 0);
}

export async function getBanners(position: "HERO" | "PROMO"): Promise<BannerDto[]> {
  const now = new Date();
  const rows = await prisma.banner.findMany({
    where: {
      position,
      isActive: true,
      AND: [{ OR: [{ startsAt: null }, { startsAt: { lte: now } }] }, { OR: [{ endsAt: null }, { endsAt: { gt: now } }] }],
    },
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      title: true,
      subtitle: true,
      imageUrl: true,
      mobileImageUrl: true,
      linkUrl: true,
      buttonText: true,
      theme: true,
      layout: true,
      accent: true,
      startsAt: true,
      endsAt: true,
    },
  });
  return rows.map((b) => ({
    ...b,
    layout: b.layout === "stage" ? "stage" : "cover",
    startsAt: b.startsAt?.toISOString() ?? null,
    endsAt: b.endsAt?.toISOString() ?? null,
  }));
}

async function getSpotlight(slug: string): Promise<SpotlightBrand | null> {
  const brand = await prisma.brand.findFirst({
    where: { slug, isActive: true },
    select: { id: true, name: true, slug: true, logoUrl: true },
  });
  if (!brand) return null;

  const where = { isActive: true, brandId: brand.id };
  const [rows, groups, productCount] = await Promise.all([
    prisma.product.findMany({ where, orderBy: [{ isFeatured: "desc" }, ...ORDER_BY.popular], take: 12, select: productCardSelect }),
    prisma.product.groupBy({ by: ["categoryId"], where, _count: { _all: true } }),
    prisma.product.count({ where }),
  ]);
  const cats = await prisma.category.findMany({
    where: { id: { in: groups.map((g) => g.categoryId) }, isActive: true },
    select: { id: true, name: true, slug: true },
  });
  const count = new Map(groups.map((g) => [g.categoryId, g._count._all]));

  return {
    brand,
    productCount,
    categories: cats
      .map((c) => ({ ...c, productCount: count.get(c.id) ?? 0 }))
      .sort((a, b) => b.productCount - a.productCount),
    products: rows.map(toProductCard),
  };
}

/** SPOTLIGHT_BRANDS-ийн дарааллаар; бараагүй брэндийг алгасна */
export async function getSpotlights(): Promise<SpotlightBrand[]> {
  const list = await Promise.all(spotlightBrands.map(getSpotlight));
  return list.filter((s): s is SpotlightBrand => !!s && s.productCount > 0);
}

export async function getHome(): Promise<HomeResponse> {
  const cards = (where: Prisma.ProductWhereInput, orderBy: Prisma.ProductOrderByWithRelationInput[], take = 8) =>
    prisma.product
      .findMany({ where: { isActive: true, ...where }, orderBy, take, select: productCardSelect })
      .then((rows) => rows.map(toProductCard));

  const [spotlights, heroBanners, promoBanners, featured, newArrivals, onSale, bestSellers, categories, brands] = await Promise.all([
    getSpotlights(),
    getBanners("HERO"),
    getBanners("PROMO"),
    cards({ isFeatured: true }, ORDER_BY.popular),
    cards({}, ORDER_BY.newest),
    cards({ maxDiscount: { gt: 0 } }, ORDER_BY.discount),
    cards({}, ORDER_BY.popular),
    getCategoryTree(),
    getBrands(),
  ]);

  // Онцлох брэндүүд брэндийн жагсаалтын эхэнд
  const order = spotlights.map((s) => s.brand.slug);
  const rank = (slug: string) => (order.includes(slug) ? order.indexOf(slug) : order.length);
  const sortedBrands = [...brands].sort((a, b) => rank(a.slug) - rank(b.slug));

  return { spotlights, heroBanners, promoBanners, featured, newArrivals, onSale, bestSellers, categories, brands: sortedBrands };
}
