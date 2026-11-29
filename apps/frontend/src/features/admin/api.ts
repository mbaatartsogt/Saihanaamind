import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AdminBannerInput,
  AdminBannerRow,
  AdminBrandInput,
  AdminBrandRow,
  AdminCategoryInput,
  AdminCategoryRow,
  AdminCouponInput,
  AdminCouponRow,
  AdminDashboard,
  AdminLowStockItem,
  AdminOrderDetail,
  AdminOrderRow,
  AdminProductDetail,
  AdminProductInput,
  AdminProductRow,
  AdminReviewRow,
  AdminUserRow,
  OrderStatus,
  Paginated,
  ReviewStatus,
  Role,
  FooterSettings,
  FooterSettingsInput,
  UploadResponse,
} from "@volt/shared";
import { siteKey } from "@/features/site/hooks";
import { api } from "@/lib/api";

/** Хоосон утгуудыг query string-ээс хасна */
const clean = (params: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== "" && v !== null));

const ak = {
  all: ["admin"] as const,
  dashboard: (days: number) => ["admin", "dashboard", days] as const,
  products: (p: object) => ["admin", "products", p] as const,
  product: (id: string) => ["admin", "product", id] as const,
  categories: ["admin", "categories"] as const,
  brands: ["admin", "brands"] as const,
  orders: (p: object) => ["admin", "orders", p] as const,
  order: (n: string) => ["admin", "order", n] as const,
  coupons: ["admin", "coupons"] as const,
  banners: ["admin", "banners"] as const,
  reviews: (p: object) => ["admin", "reviews", p] as const,
  users: (p: object) => ["admin", "users", p] as const,
  lowStock: ["admin", "low-stock"] as const,
};

/**
 * Админ өөрчлөлт хийсний дараа админы бүх cache, мөн дэлгүүрийн нийтийн
 * өгөгдлийг (нүүр, ангилал, бараа) шинэчилнэ.
 */
function useInvalidateAdmin() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: ak.all });
    void qc.invalidateQueries({
      predicate: (q) => !["admin", "auth", "admin-auth"].includes(String(q.queryKey[0])),
    });
  };
}

// ───────────── Dashboard ─────────────

export function useAdminDashboard(days: number) {
  return useQuery({
    queryKey: ak.dashboard(days),
    queryFn: async () => (await api.get<AdminDashboard>("/admin/dashboard", { params: { days } })).data,
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });
}

export function useLowStock() {
  return useQuery({
    queryKey: ak.lowStock,
    queryFn: async () => (await api.get<{ items: AdminLowStockItem[]; total: number }>("/admin/low-stock")).data,
  });
}

// ───────────── Upload ─────────────

export type UploadFolder = "products" | "banners" | "brands" | "categories";
export const MAX_UPLOAD_MB = 8;

export async function uploadImage(file: File, folder: UploadFolder = "products"): Promise<string> {
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) throw new Error(`Зураг ${MAX_UPLOAD_MB}MB-аас бага байна`);
  const { data } = await api.post<UploadResponse>("/admin/uploads", file, {
    params: { folder },
    headers: { "Content-Type": file.type || "application/octet-stream" },
    timeout: 60_000,
  });
  return data.url;
}

// ───────────── Бараа ─────────────

export interface ProductFilters {
  q?: string;
  categoryId?: string;
  brandId?: string;
  status?: "all" | "active" | "inactive" | "low" | "out";
  sort?: "updated" | "name" | "stock" | "sold" | "price";
  page?: number;
}

export function useAdminProducts(filters: ProductFilters) {
  return useQuery({
    queryKey: ak.products(filters),
    queryFn: async () =>
      (await api.get<Paginated<AdminProductRow>>("/admin/products", { params: clean({ ...filters, limit: 25 }) })).data,
    placeholderData: keepPreviousData,
  });
}

export function useAdminProduct(id: string | undefined) {
  return useQuery({
    queryKey: ak.product(id ?? "new"),
    queryFn: async () => (await api.get<{ product: AdminProductDetail }>(`/admin/products/${id}`)).data.product,
    enabled: !!id,
    staleTime: 0,
  });
}

export function useSaveProduct(id: string | undefined) {
  const invalidate = useInvalidateAdmin();
  return useMutation({
    mutationFn: async (input: AdminProductInput) =>
      id
        ? (await api.put<{ product: AdminProductDetail }>(`/admin/products/${id}`, input)).data.product
        : (await api.post<{ product: AdminProductDetail }>("/admin/products", input)).data.product,
    onSuccess: invalidate,
  });
}

export function usePatchProduct() {
  const invalidate = useInvalidateAdmin();
  return useMutation({
    mutationFn: async ({ id, ...data }: { id: string; isActive?: boolean; isFeatured?: boolean }) =>
      api.patch(`/admin/products/${id}`, data),
    onSuccess: invalidate,
  });
}

export function useDeleteProduct() {
  const invalidate = useInvalidateAdmin();
  return useMutation({
    mutationFn: async (id: string) => api.delete(`/admin/products/${id}`),
    onSuccess: invalidate,
  });
}

export function useAdjustStock() {
  const invalidate = useInvalidateAdmin();
  return useMutation({
    mutationFn: async ({ variantId, mode, value }: { variantId: string; mode: "set" | "add"; value: number }) =>
      (await api.post<{ variant: { id: string; stock: number } }>(`/admin/variants/${variantId}/stock`, { mode, value })).data
        .variant,
    onSuccess: invalidate,
  });
}

// ───────────── Ангилал, брэнд ─────────────

export function useAdminCategories() {
  return useQuery({
    queryKey: ak.categories,
    queryFn: async () => (await api.get<{ categories: AdminCategoryRow[] }>("/admin/categories")).data.categories,
  });
}

export function useAdminBrands() {
  return useQuery({
    queryKey: ak.brands,
    queryFn: async () => (await api.get<{ brands: AdminBrandRow[] }>("/admin/brands")).data.brands,
  });
}

/** Энгийн CRUD (ангилал, брэнд, купон, banner) */
function useCrud<TInput>(path: string) {
  const invalidate = useInvalidateAdmin();
  const save = useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: TInput }) =>
      id ? api.put(`/admin/${path}/${id}`, input) : api.post(`/admin/${path}`, input),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: async (id: string) => api.delete(`/admin/${path}/${id}`),
    onSuccess: invalidate,
  });
  return { save, remove };
}

export const useCategoryCrud = () => useCrud<AdminCategoryInput>("categories");
export const useBrandCrud = () => useCrud<AdminBrandInput>("brands");
export const useCouponCrud = () => useCrud<AdminCouponInput>("coupons");
export const useBannerCrud = () => useCrud<AdminBannerInput>("banners");

// ───────────── Захиалга ─────────────

export interface OrderFilters {
  q?: string;
  status?: OrderStatus;
  attention?: boolean;
  from?: string;
  to?: string;
  page?: number;
}

/** "2026-11-26" → тухайн өдрийн 00:00 (хэрэглэгчийн цагаар) ISO */
const localDayStart = (date?: string) => (date ? new Date(`${date}T00:00`).toISOString() : undefined);

export function useAdminOrders(filters: OrderFilters) {
  return useQuery({
    queryKey: ak.orders(filters),
    queryFn: async () =>
      (
        await api.get<Paginated<AdminOrderRow>>("/admin/orders", {
          params: clean({ ...filters, from: localDayStart(filters.from), to: localDayStart(filters.to), limit: 25 }),
        })
      ).data,
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
  });
}

export function useAdminOrder(orderNumber: string) {
  return useQuery({
    queryKey: ak.order(orderNumber),
    queryFn: async () => (await api.get<{ order: AdminOrderDetail }>(`/admin/orders/${orderNumber}`)).data.order,
  });
}

function useOrderAction<TVars>(orderNumber: string, request: (vars: TVars) => Promise<AdminOrderDetail>) {
  const qc = useQueryClient();
  const invalidate = useInvalidateAdmin();
  return useMutation({
    mutationFn: request,
    onSuccess: (order) => {
      qc.setQueryData(ak.order(orderNumber), order);
      invalidate();
    },
  });
}

export const useChangeOrderStatus = (orderNumber: string) =>
  useOrderAction(orderNumber, async (vars: { status: OrderStatus; reason?: string }) =>
    (await api.post<{ order: AdminOrderDetail }>(`/admin/orders/${orderNumber}/status`, vars)).data.order,
  );

export const useCheckOrderPayment = (orderNumber: string) =>
  useOrderAction(orderNumber, async () =>
    (await api.post<{ order: AdminOrderDetail }>(`/admin/orders/${orderNumber}/check-payment`)).data.order,
  );

export const useConfirmPayment = (orderNumber: string) =>
  useOrderAction(orderNumber, async (vars: { amount: number; note?: string }) =>
    (await api.post<{ order: AdminOrderDetail }>(`/admin/orders/${orderNumber}/confirm-payment`, vars)).data.order,
  );

export const useMarkRefunded = (orderNumber: string) =>
  useOrderAction(orderNumber, async () =>
    (await api.post<{ order: AdminOrderDetail }>(`/admin/orders/${orderNumber}/refund`)).data.order,
  );

// ───────────── Купон, banner ─────────────

export function useAdminCoupons() {
  return useQuery({
    queryKey: ak.coupons,
    queryFn: async () => (await api.get<{ coupons: AdminCouponRow[] }>("/admin/coupons")).data.coupons,
  });
}

export function useAdminBanners() {
  return useQuery({
    queryKey: ak.banners,
    queryFn: async () => (await api.get<{ banners: AdminBannerRow[] }>("/admin/banners")).data.banners,
  });
}

export function useReorderBanners() {
  const invalidate = useInvalidateAdmin();
  return useMutation({
    mutationFn: async (ids: string[]) => api.put("/admin/banners/reorder", { ids }),
    onSuccess: invalidate,
  });
}

// ───────────── Сэтгэгдэл, хэрэглэгч ─────────────

export function useAdminReviews(filters: { status?: ReviewStatus; q?: string; page?: number }) {
  return useQuery({
    queryKey: ak.reviews(filters),
    queryFn: async () => (await api.get<Paginated<AdminReviewRow>>("/admin/reviews", { params: clean(filters) })).data,
    placeholderData: keepPreviousData,
  });
}

export function useModerateReview() {
  const invalidate = useInvalidateAdmin();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: ReviewStatus | "DELETE" }) =>
      status === "DELETE" ? api.delete(`/admin/reviews/${id}`) : api.patch(`/admin/reviews/${id}`, { status }),
    onSuccess: invalidate,
  });
}

export function useAdminUsers(filters: { q?: string; role?: Role; page?: number }) {
  return useQuery({
    queryKey: ak.users(filters),
    queryFn: async () => (await api.get<Paginated<AdminUserRow>>("/admin/users", { params: clean(filters) })).data,
    placeholderData: keepPreviousData,
  });
}

export function usePatchUser() {
  const invalidate = useInvalidateAdmin();
  return useMutation({
    mutationFn: async ({ id, ...data }: { id: string; isActive?: boolean; role?: Role }) => api.patch(`/admin/users/${id}`, data),
    onSuccess: invalidate,
  });
}

// ───────────── Сайтын тохиргоо ─────────────

export function useAdminFooter() {
  return useQuery({
    queryKey: ["admin", "settings", "footer"],
    queryFn: async () => (await api.get<{ footer: FooterSettings }>("/admin/settings/footer")).data.footer,
    staleTime: 0,
  });
}

export function useSaveFooter() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: FooterSettingsInput) =>
      (await api.put<{ footer: FooterSettings }>("/admin/settings/footer", input)).data.footer,
    onSuccess: (footer) => {
      qc.setQueryData(["admin", "settings", "footer"], footer);
      qc.setQueryData(siteKey, { footer });
    },
  });
}
