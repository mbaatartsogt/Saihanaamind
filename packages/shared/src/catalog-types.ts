/** Каталог, сагсны API-н хариуны төрлүүд (front, back хоёулаа ашиглана) */

export interface ImageDto {
  url: string;
  alt: string;
  color?: string | null;
}

export interface BrandRef {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
}

export interface CategoryRef {
  id: string;
  name: string;
  slug: string;
}

export interface ColorSwatch {
  name: string;
  hex: string | null;
}

/** Жагсаалтын карт */
export interface ProductCard {
  id: string;
  slug: string;
  name: string;
  brand: BrandRef;
  category: CategoryRef;
  image: ImageDto | null;
  /** Хамгийн бага бодит үнэ (хямдралтай бол хямдралтай үнэ) */
  price: number;
  /** price хямдарсан бол хуучин үнэ, үгүй бол null */
  compareAtPrice: number | null;
  discountPercent: number;
  /** Олон variant-тай, үнэ нь ялгаатай бол "... -аас" гэж харуулна */
  hasPriceRange: boolean;
  avgRating: number;
  reviewCount: number;
  inStock: boolean;
  colors: ColorSwatch[];
  isNew: boolean;
  isFeatured: boolean;
  /** Ганц сонголттой, нөөцтэй бол картаас шууд сагсанд нэмнэ */
  quickAdd: { variantId: string; stock: number } | null;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface FacetOption {
  value: string;
  label: string;
  count: number;
  hex?: string | null;
}

export interface ProductFacets {
  brands: FacetOption[];
  ram: FacetOption[];
  storage: FacetOption[];
  colors: FacetOption[];
  price: { min: number; max: number };
}

export interface ProductListResponse extends Paginated<ProductCard> {
  facets: ProductFacets;
  /** category slug өгөгдсөн бол */
  category: (CategoryRef & { description: string | null; parent: CategoryRef | null; children: CategoryRef[] }) | null;
}

export type StockStatus = "in_stock" | "low_stock" | "out_of_stock";

export interface VariantDto {
  id: string;
  sku: string;
  name: string;
  color: string | null;
  colorHex: string | null;
  storage: string | null;
  ram: string | null;
  price: number;
  compareAtPrice: number | null;
  discountPercent: number;
  stock: number;
  stockStatus: StockStatus;
}

export interface SpecGroup {
  group: string;
  items: { key: string; value: string }[];
}

export interface ProductDetail extends ProductCard {
  description: string;
  shortDescription: string | null;
  images: ImageDto[];
  variants: VariantDto[];
  specs: SpecGroup[];
  breadcrumb: CategoryRef[];
  metaTitle: string | null;
  metaDescription: string | null;
}

export interface CompareResponse {
  products: (ProductCard & { variants: VariantDto[] })[];
  rows: { group: string; key: string; values: (string | null)[] }[];
}

export interface SuggestResponse {
  products: Pick<ProductCard, "id" | "slug" | "name" | "image" | "price" | "compareAtPrice" | "brand">[];
  categories: CategoryRef[];
  brands: BrandRef[];
}

export interface CategoryNode extends CategoryRef {
  description: string | null;
  imageUrl: string | null;
  icon: string | null;
  productCount: number;
  children: CategoryNode[];
}

export interface BannerDto {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  mobileImageUrl: string | null;
  linkUrl: string | null;
  buttonText: string | null;
  theme: string;
  /** stage — тунгалаг бараа зураг гэрлийн тайз дээр; cover — бүтэн зураг дэвсгэр */
  layout: BannerLayout;
  /** Тодруулах өнгө (#RRGGBB) — гэрэл, гарчгийн [[тодруулсан]] хэсэг */
  accent: string | null;
  startsAt: string | null;
  /** Байвал (30 хоногийн дотор) тоолуур харуулна */
  endsAt: string | null;
}

export const BANNER_LAYOUTS = ["stage", "cover"] as const;
export type BannerLayout = (typeof BANNER_LAYOUTS)[number];

/** Онцлох брэнд (SPOTLIGHT_BRAND) — нүүр хуудас, цэсэнд тусгайлан харуулна */
export interface SpotlightBrand {
  brand: BrandRef;
  productCount: number;
  categories: (CategoryRef & { productCount: number })[];
  products: ProductCard[];
}

export interface HomeResponse {
  /** Онцлох брэндүүд (SPOTLIGHT_BRANDS-ийн дарааллаар) */
  spotlights: SpotlightBrand[];
  heroBanners: BannerDto[];
  promoBanners: BannerDto[];
  featured: ProductCard[];
  newArrivals: ProductCard[];
  onSale: ProductCard[];
  bestSellers: ProductCard[];
  categories: CategoryNode[];
  brands: (BrandRef & { productCount: number })[];
}

export interface ReviewDto {
  id: string;
  rating: number;
  title: string | null;
  comment: string;
  author: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
}

export interface ReviewListResponse extends Paginated<ReviewDto> {
  summary: { average: number; count: number; distribution: Record<1 | 2 | 3 | 4 | 5, number> };
}

// ───────────── Cart ─────────────

export type CartIssue = "UNAVAILABLE" | "OUT_OF_STOCK" | "QTY_REDUCED";

export interface CartLine {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  variantName: string;
  color: string | null;
  colorHex: string | null;
  storage: string | null;
  image: ImageDto | null;
  unitPrice: number;
  compareAtPrice: number | null;
  /** Хэрэглэгчийн хүссэн тоо */
  quantity: number;
  /** Тооцоонд орсон тоо (нөөцөөр хязгаарлагдсан байж болно) */
  billableQuantity: number;
  lineTotal: number;
  stock: number;
  maxQuantity: number;
  issue: CartIssue | null;
}

export interface CartCoupon {
  code: string;
  description: string | null;
  discount: number;
}

export interface CartView {
  items: CartLine[];
  itemCount: number;
  subtotal: number;
  discount: number;
  shippingFee: number;
  /** Хот сонгогдоогүй бол Улаанбаатарын тарифаар тооцсон */
  shippingEstimated: boolean;
  freeShippingThreshold: number;
  remainingForFreeShipping: number;
  total: number;
  coupon: CartCoupon | null;
  couponError: string | null;
  /** Асуудалтай мөр байвал checkout хийх боломжгүй */
  canCheckout: boolean;
}
