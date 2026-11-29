import { z } from "zod";
import { ORDER_STATUSES, type OrderStatus, type Role } from "../constants.js";
import type { PaymentStatus } from "./order.js";
import type { PaymentMethod } from "./payment.js";

// ───────────── Туслах ─────────────

const trimmed = (min: number, max: number, label: string) =>
  z
    .string({ error: `${label} оруулна уу` })
    .trim()
    .min(min, { error: min <= 1 ? `${label} оруулна уу` : `${label} хамгийн багадаа ${min} тэмдэгт` })
    .max(max, { error: `${label} ${max} тэмдэгтээс хэтрэхгүй` });

/** Хоосон бол null (DB-д null хадгална) */
const nullableText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { error: `${max} тэмдэгтээс хэтрэхгүй` })
    .nullish()
    .transform((v) => (v ? v : null));

export const slugField = z
  .string({ error: "Slug оруулна уу" })
  .trim()
  .toLowerCase()
  .min(2, { error: "Slug хамгийн багадаа 2 тэмдэгт" })
  .max(160)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { error: "Зөвхөн латин жижиг үсэг, тоо, зураас (-)" });

const money = (label: string) =>
  z.coerce
    .number({ error: `${label} оруулна уу` })
    .int({ error: `${label} бүхэл тоо байна` })
    .min(0, { error: `${label} сөрөг байж болохгүй` })
    .max(1_000_000_000, { error: `${label} хэт их байна` });

/** Дотоод (/...) эсвэл https:// холбоос */
const linkField = z
  .string()
  .trim()
  .max(500)
  .nullish()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || (v.startsWith("/") && !v.startsWith("//")) || /^https:\/\//.test(v), {
    error: "Холбоос / эсвэл https:// -ээр эхэлнэ",
  });

/** Зураг: зөвхөн өөрийн /uploads/ эсвэл https:// */
const imageUrlField = z
  .string({ error: "Зураг оруулна уу" })
  .trim()
  .min(1, { error: "Зураг оруулна уу" })
  .max(1000)
  .refine((v) => v.startsWith("/uploads/") || /^https:\/\//.test(v), { error: "Зургийн хаяг буруу байна" });

const optionalDate = z
  .union([z.string(), z.date(), z.null()])
  .optional()
  .transform((v, ctx) => {
    if (v === undefined || v === null || v === "") return null;
    const d = v instanceof Date ? v : new Date(v);
    if (Number.isNaN(d.getTime())) {
      ctx.addIssue({ code: "custom", message: "Огноо буруу байна" });
      return z.NEVER;
    }
    return d;
  });

const boolParam = z
  .union([z.boolean(), z.enum(["true", "false", "1", "0"])])
  .optional()
  .transform((v) => (v === undefined ? undefined : v === true || v === "true" || v === "1"));

const page = z.coerce.number().int().min(1).max(10_000).default(1);
const limit = z.coerce.number().int().min(1).max(100).default(20);
const q = z
  .string()
  .trim()
  .max(100)
  .optional()
  .transform((v) => (v ? v : undefined));

// ───────────── Бараа ─────────────

export const adminVariantSchema = z
  .object({
    id: z.string().max(64).optional(),
    sku: z
      .string({ error: "SKU оруулна уу" })
      .trim()
      .toUpperCase()
      .min(2, { error: "SKU оруулна уу" })
      .max(64)
      .regex(/^[A-Z0-9._-]+$/, { error: "SKU: латин үсэг, тоо, - _ ." }),
    name: trimmed(1, 120, "Хувилбарын нэр"),
    color: nullableText(40),
    colorHex: z
      .string()
      .trim()
      .nullish()
      .transform((v) => (v ? v.toLowerCase() : null))
      .refine((v) => v === null || /^#[0-9a-f]{6}$/.test(v), { error: "Өнгө #RRGGBB хэлбэртэй" }),
    storage: nullableText(20),
    ram: nullableText(20),
    price: money("Үнэ").min(1, { error: "Үнэ 0-ээс их байна" }),
    salePrice: z
      .union([z.literal(""), z.null(), money("Хямдралтай үнэ")])
      .optional()
      .transform((v) => (v === "" || v === undefined || v === null ? null : v)),
    stock: z.coerce.number().int().min(0, { error: "Нөөц сөрөг байж болохгүй" }).max(1_000_000),
    /**
     * Form ачаалах үеийн нөөц. Байвал серверт (stock - stockBase) зөрүүг л нэмнэ —
     * form нээлттэй байх хооронд зарагдсан барааг дарж бичихгүй.
     */
    stockBase: z.coerce.number().int().min(0).max(1_000_000).optional(),
    lowStockThreshold: z.coerce.number().int().min(0).max(10_000).default(5),
    isActive: z.boolean().default(true),
  })
  .refine((v) => v.salePrice === null || v.salePrice < v.price, {
    error: "Хямдралтай үнэ үндсэн үнээс бага байна",
    path: ["salePrice"],
  });

export const adminImageSchema = z.object({
  url: imageUrlField,
  alt: z.string().trim().max(160).default(""),
  color: nullableText(40),
});

export const adminSpecSchema = z.object({
  group: trimmed(1, 60, "Бүлэг"),
  key: trimmed(1, 80, "Үзүүлэлт"),
  value: trimmed(1, 300, "Утга"),
});

export const adminProductSchema = z
  .object({
    name: trimmed(2, 200, "Барааны нэр"),
    slug: slugField,
    shortDescription: nullableText(300),
    description: trimmed(1, 20_000, "Тайлбар"),
    categoryId: z.string({ error: "Ангилал сонгоно уу" }).min(1, { error: "Ангилал сонгоно уу" }).max(64),
    brandId: z.string({ error: "Брэнд сонгоно уу" }).min(1, { error: "Брэнд сонгоно уу" }).max(64),
    isActive: z.boolean().default(true),
    isFeatured: z.boolean().default(false),
    keywords: z.string().trim().toLowerCase().max(500).default(""),
    metaTitle: nullableText(160),
    metaDescription: nullableText(300),
    variants: z.array(adminVariantSchema).min(1, { error: "Дор хаяж 1 хувилбар (үнэ, нөөц) оруулна уу" }).max(100),
    images: z.array(adminImageSchema).max(20, { error: "Хамгийн ихдээ 20 зураг" }).default([]),
    specs: z.array(adminSpecSchema).max(200).default([]),
  })
  .superRefine((v, ctx) => {
    const seen = new Map<string, number>();
    v.variants.forEach((variant, i) => {
      const prev = seen.get(variant.sku);
      if (prev !== undefined) {
        ctx.addIssue({ code: "custom", message: `SKU давхардсан (${prev + 1}-р хувилбартай)`, path: ["variants", i, "sku"] });
      }
      seen.set(variant.sku, i);
    });
  });
export type AdminProductInput = z.input<typeof adminProductSchema>;
export type AdminProductParsed = z.output<typeof adminProductSchema>;

export const ADMIN_PRODUCT_STATUS = ["all", "active", "inactive", "low", "out"] as const;
export const adminProductListQuerySchema = z.object({
  q,
  categoryId: z.string().max(64).optional(),
  brandId: z.string().max(64).optional(),
  status: z.enum(ADMIN_PRODUCT_STATUS).default("all"),
  sort: z.enum(["updated", "name", "stock", "sold", "price"]).default("updated"),
  page,
  limit,
});
export type AdminProductListQuery = z.input<typeof adminProductListQuerySchema>;

export const adminProductPatchSchema = z
  .object({ isActive: z.boolean().optional(), isFeatured: z.boolean().optional() })
  .refine((v) => v.isActive !== undefined || v.isFeatured !== undefined, { error: "Өөрчлөх утга алга" });

export const adminStockSchema = z.object({
  /** "set" — тодорхой тоо болгох, "add" — нэмэх/хасах */
  mode: z.enum(["set", "add"]),
  value: z.coerce.number().int().min(-1_000_000).max(1_000_000),
});

// ───────────── Ангилал, брэнд ─────────────

export const adminCategorySchema = z.object({
  name: trimmed(2, 80, "Нэр"),
  slug: slugField,
  description: nullableText(500),
  icon: nullableText(40),
  imageUrl: z
    .union([imageUrlField, z.literal(""), z.null()])
    .optional()
    .transform((v) => (v ? v : null)),
  parentId: z
    .string()
    .max(64)
    .nullish()
    .transform((v) => (v ? v : null)),
  sortOrder: z.coerce.number().int().min(-1000).max(10_000).default(0),
  isActive: z.boolean().default(true),
});
export type AdminCategoryInput = z.input<typeof adminCategorySchema>;

export const adminBrandSchema = z.object({
  name: trimmed(1, 80, "Нэр"),
  slug: slugField,
  logoUrl: z
    .union([imageUrlField, z.literal(""), z.null()])
    .optional()
    .transform((v) => (v ? v : null)),
  isActive: z.boolean().default(true),
});
export type AdminBrandInput = z.input<typeof adminBrandSchema>;

// ───────────── Захиалга ─────────────

export const adminOrderListQuerySchema = z.object({
  q,
  status: z.enum(ORDER_STATUSES).optional(),
  /** Цуцлагдсан мөртлөө төлбөр орсон гэх мэт анхаарах захиалгууд */
  attention: boolParam,
  from: optionalDate,
  to: optionalDate,
  page,
  limit,
});
export type AdminOrderListQuery = z.input<typeof adminOrderListQuerySchema>;

/** Админы шилжүүлж болох төлөвүүд */
export const ADMIN_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CANCELLED"],
  PAID: ["PROCESSING", "SHIPPED", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

export const adminOrderStatusSchema = z
  .object({
    status: z.enum(ORDER_STATUSES),
    reason: z
      .string()
      .trim()
      .max(300)
      .optional()
      .transform((v) => (v ? v : undefined)),
  })
  .refine((v) => v.status !== "CANCELLED" || !!v.reason, { error: "Цуцлах шалтгаанаа бичнэ үү", path: ["reason"] });
export type AdminOrderStatusInput = z.input<typeof adminOrderStatusSchema>;

// ───────────── Купон ─────────────

/** Дансаар шилжүүлсэн төлбөрийг гараар баталгаажуулах */
export const adminConfirmPaymentSchema = z.object({
  amount: z.coerce.number({ error: "Орсон дүнг оруулна уу" }).int().min(1, { error: "Орсон дүнг оруулна уу" }).max(1_000_000_000),
  note: z
    .string()
    .trim()
    .max(300)
    .optional()
    .transform((v) => (v ? v : undefined)),
});
export type AdminConfirmPaymentInput = z.input<typeof adminConfirmPaymentSchema>;

export const adminCouponSchema = z
  .object({
    code: z
      .string({ error: "Код оруулна уу" })
      .trim()
      .toUpperCase()
      .min(3, { error: "Код хамгийн багадаа 3 тэмдэгт" })
      .max(40)
      .regex(/^[A-Z0-9_-]+$/, { error: "Код: латин том үсэг, тоо, - _" }),
    description: nullableText(200),
    type: z.enum(["PERCENT", "FIXED"]),
    value: z.coerce.number().int().min(1, { error: "Утга 0-ээс их байна" }).max(1_000_000_000),
    minOrderAmount: money("Доод дүн").default(0),
    maxDiscount: z
      .union([z.literal(""), z.null(), money("Дээд хөнгөлөлт")])
      .optional()
      .transform((v) => (v === "" || v === undefined || v === null ? null : v)),
    usageLimit: z
      .union([z.literal(""), z.null(), z.coerce.number().int().min(1).max(10_000_000)])
      .optional()
      .transform((v) => (v === "" || v === undefined || v === null ? null : v)),
    perUserLimit: z
      .union([z.literal(""), z.null(), z.coerce.number().int().min(1).max(1000)])
      .optional()
      .transform((v) => (v === "" || v === undefined || v === null ? null : v)),
    startsAt: optionalDate,
    expiresAt: optionalDate,
    isActive: z.boolean().default(true),
  })
  .refine((v) => v.type !== "PERCENT" || v.value <= 100, { error: "Хувь 1-100 хооронд", path: ["value"] })
  .refine((v) => !v.startsAt || !v.expiresAt || v.startsAt < v.expiresAt, {
    error: "Дуусах огноо эхлэхээс хойш байна",
    path: ["expiresAt"],
  });
export type AdminCouponInput = z.input<typeof adminCouponSchema>;

// ───────────── Banner ─────────────

export const adminBannerSchema = z
  .object({
    title: trimmed(2, 120, "Гарчиг"),
    subtitle: nullableText(240),
    imageUrl: imageUrlField,
    mobileImageUrl: z
      .union([imageUrlField, z.literal(""), z.null()])
      .optional()
      .transform((v) => (v ? v : null)),
    linkUrl: linkField,
    buttonText: nullableText(40),
    position: z.enum(["HERO", "PROMO"]),
    theme: z.enum(["dark", "light"]).default("dark"),
    layout: z.enum(["stage", "cover"]).default("cover"),
    accent: z
      .string()
      .trim()
      .nullish()
      .transform((v) => (v ? v.toLowerCase() : null))
      .refine((v) => v === null || /^#[0-9a-f]{6}$/.test(v), { error: "Өнгө #RRGGBB хэлбэртэй" }),
    sortOrder: z.coerce.number().int().min(-1000).max(10_000).default(0),
    isActive: z.boolean().default(true),
    startsAt: optionalDate,
    endsAt: optionalDate,
  })
  .refine((v) => !v.startsAt || !v.endsAt || v.startsAt < v.endsAt, {
    error: "Дуусах огноо эхлэхээс хойш байна",
    path: ["endsAt"],
  });
export type AdminBannerInput = z.input<typeof adminBannerSchema>;

export const adminReorderSchema = z.object({
  ids: z.array(z.string().min(1).max(64)).min(1).max(200),
});

// ───────────── Сэтгэгдэл ─────────────

export const REVIEW_STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];
export const REVIEW_STATUS_LABELS: Record<ReviewStatus, string> = {
  PENDING: "Хүлээгдэж буй",
  APPROVED: "Батлагдсан",
  REJECTED: "Татгалзсан",
};

export const adminReviewListQuerySchema = z.object({
  status: z.enum(REVIEW_STATUSES).optional(),
  q,
  page,
  limit,
});
export const adminReviewStatusSchema = z.object({ status: z.enum(REVIEW_STATUSES) });

// ───────────── Хэрэглэгч ─────────────

export const adminUserListQuerySchema = z.object({
  q,
  role: z.enum(["CUSTOMER", "ADMIN"]).optional(),
  page,
  limit,
});
export const adminUserPatchSchema = z
  .object({ isActive: z.boolean().optional(), role: z.enum(["CUSTOMER", "ADMIN"]).optional() })
  .refine((v) => v.isActive !== undefined || v.role !== undefined, { error: "Өөрчлөх утга алга" });

export const adminDashboardQuerySchema = z.object({
  days: z.coerce.number().int().refine((v) => [7, 30, 90].includes(v), { error: "7, 30, 90 хоногоос сонгоно" }).default(30),
});

// ═════════════ Хариултын төрлүүд ═════════════

export interface AdminDashboard {
  days: number;
  kpis: {
    revenue: number;
    revenuePrev: number;
    orders: number;
    ordersPrev: number;
    avgOrder: number;
    newCustomers: number;
    newCustomersPrev: number;
  };
  /** Өдөр бүрийн борлуулалт (төлөгдсөн захиалгаар, Улаанбаатарын цагаар) */
  series: { date: string; revenue: number; orders: number }[];
  statusCounts: Record<OrderStatus, number>;
  topProducts: { productId: string | null; name: string; quantity: number; revenue: number; imageUrl: string | null }[];
  lowStock: AdminLowStockItem[];
  lowStockTotal: number;
  pendingReviews: number;
  attentionOrders: number;
  toShip: number;
  recentOrders: AdminOrderRow[];
}

export interface AdminLowStockItem {
  variantId: string;
  productId: string;
  productName: string;
  variantName: string;
  sku: string;
  stock: number;
  threshold: number;
  imageUrl: string | null;
}

export interface AdminProductRow {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  category: string;
  brand: string;
  minPrice: number;
  maxDiscount: number;
  totalStock: number;
  variantCount: number;
  lowStockCount: number;
  soldCount: number;
  isActive: boolean;
  isFeatured: boolean;
  updatedAt: string;
}

export interface AdminProductDetail {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  description: string;
  categoryId: string;
  brandId: string;
  isActive: boolean;
  isFeatured: boolean;
  keywords: string;
  metaTitle: string | null;
  metaDescription: string | null;
  variants: {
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
    isActive: boolean;
  }[];
  images: { url: string; alt: string; color: string | null }[];
  specs: { group: string; key: string; value: string }[];
  soldCount: number;
  orderCount: number;
}

export interface AdminCategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  imageUrl: string | null;
  parentId: string | null;
  sortOrder: number;
  isActive: boolean;
  productCount: number;
}

export interface AdminBrandRow {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  isActive: boolean;
  productCount: number;
}

export interface AdminOrderRow {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  total: number;
  itemCount: number;
  customerName: string;
  customerPhone: string;
  city: string;
  createdAt: string;
  paidAt: string | null;
  paymentStatus: PaymentStatus | null;
  /** Цуцлагдсан мөртлөө төлбөр орсон → буцаан олголт шаардлагатай */
  needsAttention: boolean;
}

export interface AdminPaymentEvent {
  id: string;
  type: string;
  payload: unknown;
  createdAt: string;
}

export interface AdminOrderDetail {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  /** Дансаар шилжүүлэх төлбөрийг админ гараар баталгаажуулж болох эсэх */
  canConfirmPayment: boolean;
  allowedTransitions: OrderStatus[];
  needsAttention: boolean;
  createdAt: string;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  expiresAt: string | null;
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  couponCode: string | null;
  note: string | null;
  customer: { id: string; name: string; email: string | null; phone: string | null };
  shipping: { name: string; phone: string; city: string; district: string; khoroo: string | null; detail: string };
  items: {
    productId: string | null;
    productSlug: string | null;
    name: string;
    variantName: string;
    sku: string;
    imageUrl: string | null;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }[];
  payments: {
    id: string;
    provider: PaymentMethod;
    invoiceId: string;
    status: PaymentStatus;
    amount: number;
    paidAmount: number | null;
    qpayPaymentId: string | null;
    createdAt: string;
    paidAt: string | null;
    expiresAt: string;
  }[];
  events: AdminPaymentEvent[];
}

export interface AdminCouponRow {
  id: string;
  code: string;
  description: string | null;
  type: "PERCENT" | "FIXED";
  value: number;
  minOrderAmount: number;
  maxDiscount: number | null;
  usageLimit: number | null;
  usedCount: number;
  perUserLimit: number | null;
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface AdminBannerRow {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  mobileImageUrl: string | null;
  linkUrl: string | null;
  buttonText: string | null;
  position: "HERO" | "PROMO";
  theme: "dark" | "light";
  layout: "stage" | "cover";
  accent: string | null;
  sortOrder: number;
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
}

export interface AdminReviewRow {
  id: string;
  rating: number;
  title: string | null;
  comment: string;
  status: ReviewStatus;
  isVerifiedPurchase: boolean;
  createdAt: string;
  product: { id: string; name: string; slug: string };
  user: { id: string; name: string; email: string | null };
}

export interface AdminUserRow {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: Role;
  isActive: boolean;
  createdAt: string;
  orderCount: number;
  totalSpent: number;
}

export interface UploadResponse {
  url: string;
}
