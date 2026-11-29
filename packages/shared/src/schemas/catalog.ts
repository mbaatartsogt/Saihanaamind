import { z } from "zod";

export const PRODUCT_SORTS = ["newest", "popular", "price_asc", "price_desc", "rating", "discount"] as const;
export type ProductSort = (typeof PRODUCT_SORTS)[number];

export const PRODUCT_SORT_LABELS: Record<ProductSort, string> = {
  newest: "Шинэ нь эхэндээ",
  popular: "Их борлуулалттай",
  price_asc: "Үнэ: багаас их",
  price_desc: "Үнэ: ихээс бага",
  rating: "Үнэлгээ өндөр",
  discount: "Хямдрал их",
};

/** "a,b,c" эсвэл ["a","b"] → ["a","b","c"] (query string-д аль аль нь ирж болно) */
const csv = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((v) => {
    if (!v) return undefined;
    const list = (Array.isArray(v) ? v : v.split(","))
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 20);
    return list.length ? list : undefined;
  });

const boolParam = z
  .union([z.boolean(), z.enum(["true", "false", "1", "0"])])
  .optional()
  .transform((v) => (v === undefined ? undefined : v === true || v === "true" || v === "1"));

const money = z.coerce.number().int().min(0).max(1_000_000_000).optional();

export const productListQuerySchema = z
  .object({
    q: z.string().trim().max(100).optional().transform((v) => (v ? v : undefined)),
    category: z.string().trim().max(80).optional(),
    brand: csv,
    minPrice: money,
    maxPrice: money,
    ram: csv,
    storage: csv,
    color: csv,
    inStock: boolParam,
    onSale: boolParam,
    featured: boolParam,
    sort: z.enum(PRODUCT_SORTS).default("newest"),
    page: z.coerce.number().int().min(1).max(1000).default(1),
    limit: z.coerce.number().int().min(1).max(48).default(24),
  })
  .refine((v) => v.minPrice === undefined || v.maxPrice === undefined || v.minPrice <= v.maxPrice, {
    error: "Доод үнэ дээд үнээс их байж болохгүй",
    path: ["minPrice"],
  });
export type ProductListQuery = z.input<typeof productListQuerySchema>;

export const searchSuggestQuerySchema = z.object({
  q: z.string().trim().min(1).max(100),
});

export const compareQuerySchema = z.object({
  ids: csv.pipe(
    z
      .array(z.string().min(1).max(64))
      .min(1, { error: "Харьцуулах бараа сонгоно уу" })
      .max(4, { error: "Хамгийн ихдээ 4 бараа харьцуулна" }),
  ),
});

export const slugParamSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1)
    .max(160)
    .regex(/^[a-z0-9-]+$/, { error: "Буруу хаяг" }),
});

export const productIdParamSchema = z.object({
  productId: z.string().min(1).max(64),
});

export const REVIEW_SORTS = ["newest", "highest", "lowest"] as const;

export const reviewListQuerySchema = z.object({
  sort: z.enum(REVIEW_SORTS).default("newest"),
  page: z.coerce.number().int().min(1).max(500).default(1),
  limit: z.coerce.number().int().min(1).max(20).default(10),
});

export const createReviewSchema = z.object({
  rating: z.coerce.number().int().min(1, { error: "Үнэлгээ сонгоно уу" }).max(5),
  title: z
    .string()
    .trim()
    .max(80, { error: "Гарчиг 80 тэмдэгтээс бага байна" })
    .optional()
    .transform((v) => (v ? v : undefined)),
  comment: z
    .string({ error: "Сэтгэгдлээ бичнэ үү" })
    .trim()
    .min(10, { error: "Сэтгэгдэл хамгийн багадаа 10 тэмдэгт байна" })
    .max(2000, { error: "Сэтгэгдэл 2000 тэмдэгтээс хэтрэхгүй" }),
});
export type CreateReviewInput = z.input<typeof createReviewSchema>;
