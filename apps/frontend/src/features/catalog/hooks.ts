import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  BrandRef,
  CategoryNode,
  CompareResponse,
  CreateReviewInput,
  HomeResponse,
  ProductCard,
  ProductDetail,
  ProductListResponse,
  ReviewListResponse,
  SpotlightBrand,
  SuggestResponse,
} from "@volt/shared";
import { api } from "@/lib/api";

/** URLSearchParams-д хоосон утгыг оруулахгүй */
function toParams(obj: Record<string, unknown>) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null || v === "" || v === false) continue;
    if (Array.isArray(v)) {
      if (v.length) params.set(k, v.join(","));
    } else params.set(k, String(v));
  }
  return params;
}

export function useHome() {
  return useQuery({
    queryKey: ["home"],
    queryFn: async () => (await api.get<HomeResponse>("/home")).data,
    staleTime: 60_000,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: async () => (await api.get<{ categories: CategoryNode[] }>("/categories")).data.categories,
    staleTime: 5 * 60_000,
  });
}

export function useBrands() {
  return useQuery({
    queryKey: ["brands"],
    queryFn: async () => (await api.get<{ brands: (BrandRef & { productCount: number })[] }>("/brands")).data.brands,
    staleTime: 5 * 60_000,
  });
}

export interface ProductQuery {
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
  sort?: string;
  page?: number;
  limit?: number;
}

export function useProducts(query: ProductQuery, enabled = true) {
  return useQuery({
    queryKey: ["products", query],
    queryFn: async () =>
      (await api.get<ProductListResponse>("/products", { params: toParams(query as Record<string, unknown>) })).data,
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useProduct(slug: string | undefined) {
  return useQuery({
    queryKey: ["product", slug],
    queryFn: async () => (await api.get<{ product: ProductDetail }>(`/products/${slug}`)).data.product,
    enabled: !!slug,
  });
}

export function useRelated(slug: string | undefined) {
  return useQuery({
    queryKey: ["product", slug, "related"],
    queryFn: async () => (await api.get<{ products: ProductCard[] }>(`/products/${slug}/related`)).data.products,
    enabled: !!slug,
  });
}

export function useReviews(slug: string | undefined, sort: string, page: number) {
  return useQuery({
    queryKey: ["product", slug, "reviews", sort, page],
    queryFn: async () =>
      (await api.get<ReviewListResponse>(`/products/${slug}/reviews`, { params: { sort, page, limit: 5 } })).data,
    enabled: !!slug,
    placeholderData: keepPreviousData,
  });
}

export function useCreateReview(slug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateReviewInput) =>
      (await api.post<{ message: string }>(`/products/${slug}/reviews`, input)).data.message,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["product", slug, "reviews"] }),
  });
}

export function useSuggest(q: string) {
  const term = q.trim();
  return useQuery({
    queryKey: ["suggest", term],
    queryFn: async ({ signal }) =>
      (await api.get<SuggestResponse>("/products/search/suggest", { params: { q: term }, signal })).data,
    enabled: term.length >= 2,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
}

export function useCompare(ids: string[]) {
  return useQuery({
    queryKey: ["compare", ids],
    queryFn: async () => (await api.get<CompareResponse>("/products/compare", { params: { ids: ids.join(",") } })).data,
    enabled: ids.length > 0,
    placeholderData: keepPreviousData,
  });
}

/** Онцлох брэндүүд (цэс, ангиллын хуудсанд) — бараагүй хөнгөн хувилбар */
export function useSpotlights() {
  return useQuery({
    queryKey: ["spotlights"],
    queryFn: async () => (await api.get<{ spotlights: SpotlightBrand[] }>("/spotlights")).data.spotlights,
    staleTime: 5 * 60_000,
  });
}

/** Онцлох брэндийн бараатай ангиллуудыг цэсэнд эхэнд гаргахад */
export function spotlightCategorySlugs(spotlights: SpotlightBrand[] | undefined) {
  return new Set((spotlights ?? []).flatMap((s) => s.categories.map((c) => c.slug)));
}
