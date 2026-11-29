import type {
  AdminBannerRow,
  AdminBrandRow,
  AdminCategoryRow,
  AdminCouponRow,
  AdminReviewRow,
  AdminUserRow,
  Paginated,
  ReviewStatus,
  Role,
} from "@volt/shared";
import type { z } from "zod";
import type {
  adminBannerSchema,
  adminBrandSchema,
  adminCategorySchema,
  adminCouponSchema,
} from "@volt/shared";
import type { Prisma } from "../../generated/prisma/client.js";
import { AppError, conflict, notFound } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { recomputeProductRating } from "../../lib/productStats.js";
import { REVENUE_STATUSES } from "./dashboard.service.js";

type CategoryInput = z.output<typeof adminCategorySchema>;
type BrandInput = z.output<typeof adminBrandSchema>;
type CouponInput = z.output<typeof adminCouponSchema>;
type BannerInput = z.output<typeof adminBannerSchema>;

const fieldError = (field: string, message: string) => new AppError(422, message, "VALIDATION_ERROR", { [field]: [message] });

// ───────────── Ангилал ─────────────

export async function listCategories(): Promise<AdminCategoryRow[]> {
  const rows = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: true } } },
  });
  return rows.map(({ _count, createdAt: _c, updatedAt: _u, ...c }) => ({ ...c, productCount: _count.products }));
}

async function assertCategory(input: CategoryInput, id?: string) {
  const dup = await prisma.category.findUnique({ where: { slug: input.slug }, select: { id: true } });
  if (dup && dup.id !== id) throw fieldError("slug", "Энэ slug өөр ангилалд ашиглагдсан байна");
  if (!input.parentId) return;
  if (input.parentId === id) throw fieldError("parentId", "Ангилал өөрийгөө эх ангилал болгох боломжгүй");
  // Мөчлөг үүсэхээс хамгаална (эх ангиллын гинжинд өөрөө байх)
  let cursor: string | null = input.parentId;
  for (let depth = 0; cursor && depth < 20; depth++) {
    if (cursor === id) throw fieldError("parentId", "Дэд ангиллаа эх ангилал болгох боломжгүй");
    const parent: { parentId: string | null } | null = await prisma.category.findUnique({
      where: { id: cursor },
      select: { parentId: true },
    });
    if (!parent) throw fieldError("parentId", "Эх ангилал олдсонгүй");
    cursor = parent.parentId;
  }
}

export async function createCategory(input: CategoryInput) {
  await assertCategory(input);
  return prisma.category.create({ data: input, select: { id: true } });
}

export async function updateCategory(id: string, input: CategoryInput) {
  await assertCategory(input, id);
  return prisma.category.update({ where: { id }, data: input, select: { id: true } });
}

export async function deleteCategory(id: string) {
  const c = await prisma.category.findUnique({
    where: { id },
    select: { _count: { select: { products: true, children: true } } },
  });
  if (!c) throw notFound("Ангилал олдсонгүй");
  if (c._count.products) throw conflict(`Энэ ангилалд ${c._count.products} бараа байна. Эхлээд барааг өөр ангилал руу шилжүүлнэ үү.`, "HAS_PRODUCTS");
  if (c._count.children) throw conflict("Дэд ангилалтай тул устгах боломжгүй", "HAS_CHILDREN");
  await prisma.category.delete({ where: { id } });
}

// ───────────── Брэнд ─────────────

export async function listBrands(): Promise<AdminBrandRow[]> {
  const rows = await prisma.brand.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true } } },
  });
  return rows.map((b) => ({
    id: b.id,
    name: b.name,
    slug: b.slug,
    logoUrl: b.logoUrl,
    isActive: b.isActive,
    productCount: b._count.products,
  }));
}

async function assertBrand(input: BrandInput, id?: string) {
  const [bySlug, byName] = await Promise.all([
    prisma.brand.findUnique({ where: { slug: input.slug }, select: { id: true } }),
    prisma.brand.findUnique({ where: { name: input.name }, select: { id: true } }),
  ]);
  if (bySlug && bySlug.id !== id) throw fieldError("slug", "Энэ slug өөр брэндэд ашиглагдсан байна");
  if (byName && byName.id !== id) throw fieldError("name", "Ийм нэртэй брэнд бүртгэлтэй байна");
}

export async function createBrand(input: BrandInput) {
  await assertBrand(input);
  return prisma.brand.create({ data: input, select: { id: true } });
}

export async function updateBrand(id: string, input: BrandInput) {
  await assertBrand(input, id);
  return prisma.brand.update({ where: { id }, data: input, select: { id: true } });
}

export async function deleteBrand(id: string) {
  const b = await prisma.brand.findUnique({ where: { id }, select: { _count: { select: { products: true } } } });
  if (!b) throw notFound("Брэнд олдсонгүй");
  if (b._count.products) throw conflict(`Энэ брэнд ${b._count.products} бараатай тул устгах боломжгүй`, "HAS_PRODUCTS");
  await prisma.brand.delete({ where: { id } });
}

// ───────────── Купон ─────────────

const iso = (d: Date | null) => d?.toISOString() ?? null;

export async function listCoupons(): Promise<AdminCouponRow[]> {
  const rows = await prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });
  return rows.map(({ updatedAt: _u, ...c }) => ({
    ...c,
    startsAt: iso(c.startsAt),
    expiresAt: iso(c.expiresAt),
    createdAt: c.createdAt.toISOString(),
  }));
}

export async function createCoupon(input: CouponInput) {
  const dup = await prisma.coupon.findUnique({ where: { code: input.code }, select: { id: true } });
  if (dup) throw fieldError("code", "Ийм кодтой купон бүртгэлтэй байна");
  return prisma.coupon.create({ data: input, select: { id: true } });
}

export async function updateCoupon(id: string, input: CouponInput) {
  const dup = await prisma.coupon.findUnique({ where: { code: input.code }, select: { id: true } });
  if (dup && dup.id !== id) throw fieldError("code", "Ийм кодтой купон бүртгэлтэй байна");
  const cur = await prisma.coupon.findUnique({ where: { id }, select: { usedCount: true } });
  if (!cur) throw notFound("Купон олдсонгүй");
  if (input.usageLimit !== null && input.usageLimit < cur.usedCount) {
    throw fieldError("usageLimit", `Аль хэдийн ${cur.usedCount} удаа ашиглагдсан тул үүнээс бага хязгаар тавих боломжгүй`);
  }
  return prisma.coupon.update({ where: { id }, data: input, select: { id: true } });
}

/** Захиалгад код нь snapshot-оор хадгалагдсан тул устгаж болно */
export async function deleteCoupon(id: string) {
  await prisma.coupon.delete({ where: { id } });
}

// ───────────── Banner ─────────────

export async function listBanners(): Promise<AdminBannerRow[]> {
  const rows = await prisma.banner.findMany({ orderBy: [{ position: "asc" }, { sortOrder: "asc" }] });
  return rows.map((b) => ({
    id: b.id,
    title: b.title,
    subtitle: b.subtitle,
    imageUrl: b.imageUrl,
    mobileImageUrl: b.mobileImageUrl,
    linkUrl: b.linkUrl,
    buttonText: b.buttonText,
    position: b.position,
    theme: b.theme === "light" ? "light" : "dark",
    layout: b.layout === "stage" ? "stage" : "cover",
    accent: b.accent,
    sortOrder: b.sortOrder,
    isActive: b.isActive,
    startsAt: iso(b.startsAt),
    endsAt: iso(b.endsAt),
  }));
}

export async function createBanner(input: BannerInput) {
  // Шинэ banner-ийг тухайн байрлалын төгсгөлд
  if (input.sortOrder === 0) {
    const last = await prisma.banner.aggregate({ where: { position: input.position }, _max: { sortOrder: true } });
    input = { ...input, sortOrder: (last._max.sortOrder ?? -1) + 1 };
  }
  return prisma.banner.create({ data: input, select: { id: true } });
}

export async function updateBanner(id: string, input: BannerInput) {
  return prisma.banner.update({ where: { id }, data: input, select: { id: true } });
}

export async function deleteBanner(id: string) {
  await prisma.banner.delete({ where: { id } });
}

/** Дарааллыг ids-ийн эрэмбээр 0,1,2... болгоно */
export async function reorderBanners(ids: string[]) {
  await prisma.$transaction(ids.map((id, i) => prisma.banner.update({ where: { id }, data: { sortOrder: i } })));
}

// ───────────── Сэтгэгдэл ─────────────

export async function listReviews(query: {
  status?: ReviewStatus;
  q?: string;
  page: number;
  limit: number;
}): Promise<Paginated<AdminReviewRow>> {
  const where: Prisma.ReviewWhereInput = {};
  if (query.status) where.status = query.status;
  if (query.q) {
    where.OR = [
      { comment: { contains: query.q, mode: "insensitive" } },
      { product: { name: { contains: query.q, mode: "insensitive" } } },
      { user: { name: { contains: query.q, mode: "insensitive" } } },
    ];
  }
  const [rows, total] = await Promise.all([
    prisma.review.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      include: {
        product: { select: { id: true, name: true, slug: true } },
        user: { select: { id: true, name: true, email: true } },
      },
    }),
    prisma.review.count({ where }),
  ]);
  return {
    items: rows.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      status: r.status,
      isVerifiedPurchase: r.isVerifiedPurchase,
      createdAt: r.createdAt.toISOString(),
      product: r.product,
      user: r.user,
    })),
    page: query.page,
    limit: query.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.limit)),
  };
}

export async function setReviewStatus(id: string, status: ReviewStatus) {
  await prisma.$transaction(async (tx) => {
    const r = await tx.review.update({ where: { id }, data: { status }, select: { productId: true } });
    await recomputeProductRating(tx, r.productId);
  });
}

export async function deleteReview(id: string) {
  await prisma.$transaction(async (tx) => {
    const r = await tx.review.delete({ where: { id }, select: { productId: true } });
    await recomputeProductRating(tx, r.productId);
  });
}

// ───────────── Хэрэглэгч ─────────────

export async function listUsers(query: { q?: string; role?: Role; page: number; limit: number }): Promise<Paginated<AdminUserRow>> {
  const where: Prisma.UserWhereInput = {};
  if (query.role) where.role = query.role;
  if (query.q) {
    const digits = query.q.replace(/\D/g, "");
    where.OR = [
      { name: { contains: query.q, mode: "insensitive" } },
      { email: { contains: query.q.toLowerCase() } },
      ...(digits.length >= 4 ? [{ phone: { contains: digits } }] : []),
    ];
  }
  const [rows, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true },
    }),
    prisma.user.count({ where }),
  ]);
  const spent = rows.length
    ? await prisma.order.groupBy({
        by: ["userId"],
        where: { userId: { in: rows.map((r) => r.id) }, status: { in: [...REVENUE_STATUSES] } },
        _sum: { total: true },
        _count: { _all: true },
      })
    : [];
  const spentOf = new Map(spent.map((s) => [s.userId, s]));
  return {
    items: rows.map((u) => ({
      ...u,
      createdAt: u.createdAt.toISOString(),
      orderCount: spentOf.get(u.id)?._count._all ?? 0,
      totalSpent: spentOf.get(u.id)?._sum.total ?? 0,
    })),
    page: query.page,
    limit: query.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.limit)),
  };
}

export async function patchUser(id: string, adminId: string, data: { isActive?: boolean; role?: Role }) {
  if (id === adminId) throw conflict("Өөрийн эрх, төлөвийг өөрчлөх боломжгүй", "SELF_CHANGE");
  const user = await prisma.user.findUnique({ where: { id }, select: { role: true, isActive: true } });
  if (!user) throw notFound("Хэрэглэгч олдсонгүй");

  const losesAdmin = user.role === "ADMIN" && (data.role === "CUSTOMER" || data.isActive === false);
  if (losesAdmin) {
    const admins = await prisma.user.count({ where: { role: "ADMIN", isActive: true } });
    if (admins <= 1) throw conflict("Сүүлийн идэвхтэй админыг хасах боломжгүй", "LAST_ADMIN");
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id }, data });
    // Хаагдсан эсвэл эрх нь өөрчлөгдсөн бол бүх сессийг дуусгана
    if (data.isActive === false || data.role !== undefined) {
      await tx.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
    }
  });
}
