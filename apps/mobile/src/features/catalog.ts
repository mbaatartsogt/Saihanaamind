import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  BrandRef,
  CategoryNode,
  CompareResponse,
  CreateReviewInput,
  HomeResponse,
  ProductCard,
  ProductDetail,
  ProductListQuery,
  ProductListResponse,
  ReviewListResponse,
  SuggestResponse,
} from "@volt/shared";
import { api } from "@/lib/api";

export function useHome() {
  return useQuery({
    queryKey: ["home"],
    queryFn: () => api.get<HomeResponse>("/home"),
    staleTime: 60_000,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: async () => (await api.get<{ categories: CategoryNode[] }>("/categories")).categories,
    staleTime: 10 * 60_000,
  });
}

export function useBrands() {
  return useQuery({
    queryKey: ["brands"],
    queryFn: async () => (await api.get<{ brands: (BrandRef & { productCount: number })[] }>("/brands")).brands,
    staleTime: 10 * 60_000,
  });
}

export type ListQuery = Omit<ProductListQuery, "page" | "limit">;

/** Бараан жагсаалт — доош гүйлгэхэд дараагийн хуудсыг автоматаар ачаална */
export function useProductList(query: ListQuery) {
  return useInfiniteQuery({
    queryKey: ["products", query],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      api.get<ProductListResponse>("/products", { ...(query as Record<string, string>), page: pageParam, limit: 20 }, signal),
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
  });
}

export function useSuggest(q: string) {
  const term = q.trim();
  return useQuery({
    queryKey: ["suggest", term],
    queryFn: ({ signal }) => api.get<SuggestResponse>("/products/search/suggest", { q: term }, signal),
    enabled: term.length >= 2,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

export function useProduct(slug: string | undefined) {
  return useQuery({
    queryKey: ["product", slug],
    queryFn: async () => (await api.get<{ product: ProductDetail }>(`/products/${slug}`)).product,
    enabled: !!slug,
  });
}

export function useRelated(slug: string | undefined) {
  return useQuery({
    queryKey: ["product", slug, "related"],
    queryFn: async () => (await api.get<{ products: ProductCard[] }>(`/products/${slug}/related`)).products,
    enabled: !!slug,
  });
}

export type ReviewSort = "newest" | "highest" | "lowest";

export function useReviews(slug: string | undefined, sort: ReviewSort = "newest") {
  return useInfiniteQuery({
    queryKey: ["reviews", slug, sort],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => api.get<ReviewListResponse>(`/products/${slug}/reviews`, { sort, page: pageParam, limit: 5 }),
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
    enabled: !!slug,
  });
}

export function useCreateReview(slug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateReviewInput) => (await api.post<{ message: string }>(`/products/${slug}/reviews`, input)).message,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["reviews", slug] }),
  });
}

export function useCompareProducts(ids: string[]) {
  return useQuery({
    queryKey: ["compare", ids],
    queryFn: () => api.get<CompareResponse>("/products/compare", { ids: ids.join(",") }),
    enabled: ids.length > 0,
    placeholderData: keepPreviousData,
  });
}
