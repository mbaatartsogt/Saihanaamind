import { formatMNT, type AdminProductRow } from "@volt/shared";
import { ExternalLink, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { ConfirmDialog, EmptyState, PageHeader, Panel, SearchInput, Switch, table } from "@/components/admin/ui";
import { Pagination } from "@/components/catalog/Pagination";
import { Button } from "@/components/ui/button";
import { Dropdown, DropdownContent, DropdownItem, DropdownSeparator, DropdownTrigger } from "@/components/ui/dropdown";
import { Select } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAdminBrands,
  useAdminCategories,
  useAdminProducts,
  useDeleteProduct,
  usePatchProduct,
  type ProductFilters,
} from "@/features/admin/api";
import { getErrorMessage } from "@/lib/api";
import { usePageTitle } from "@/lib/usePageTitle";
import { assetUrl, cn } from "@/lib/utils";

const STATUS_TABS: { value: NonNullable<ProductFilters["status"]>; label: string }[] = [
  { value: "all", label: "Бүгд" },
  { value: "active", label: "Идэвхтэй" },
  { value: "inactive", label: "Идэвхгүй" },
  { value: "low", label: "Нөөц бага" },
  { value: "out", label: "Дууссан" },
];

const SORTS: { value: NonNullable<ProductFilters["sort"]>; label: string }[] = [
  { value: "updated", label: "Сүүлд засварласан" },
  { value: "name", label: "Нэрээр" },
  { value: "stock", label: "Нөөц багаас" },
  { value: "sold", label: "Их зарагдсан" },
  { value: "price", label: "Үнэ ихээс" },
];

function Row({ p, onDelete }: { p: AdminProductRow; onDelete: (p: AdminProductRow) => void }) {
  const patch = usePatchProduct();
  const toggle = (field: "isActive" | "isFeatured", value: boolean) =>
    patch.mutate(
      { id: p.id, [field]: value },
      {
        onSuccess: () => toast.success(field === "isActive" ? (value ? "Идэвхжүүллээ" : "Идэвхгүй болголоо") : value ? "Онцлох болголоо" : "Онцлохоос хаслаа"),
        onError: (err) => toast.error(getErrorMessage(err)),
      },
    );

  return (
    <tr className={cn(table.row, !p.isActive && "text-muted")}>
      <td className={table.td}>
        <div className="flex items-center gap-3">
          <div className="size-11 shrink-0 overflow-hidden rounded-md bg-surface">
            {p.imageUrl && <img src={assetUrl(p.imageUrl)} alt="" loading="lazy" className="size-full object-contain p-1" />}
          </div>
          <div className="min-w-0">
            <Link to={`/admin/products/${p.id}`} className="line-clamp-1 font-medium text-ink hover:underline">
              {p.name}
            </Link>
            <span className="text-xs text-muted">
              {p.brand} · {p.category} · {p.variantCount} хувилбар
            </span>
          </div>
        </div>
      </td>
      <td className={cn(table.td, table.num)}>
        {formatMNT(p.minPrice)}
        {p.maxDiscount > 0 && <span className="ml-1.5 text-xs font-medium text-sale">-{p.maxDiscount}%</span>}
      </td>
      <td className={cn(table.td, table.num)}>
        <span className={cn("font-medium", p.totalStock === 0 ? "text-sale" : p.lowStockCount ? "text-warning" : "")}>{p.totalStock}</span>
        {p.lowStockCount > 0 && p.totalStock > 0 && <span className="block text-xs text-warning">{p.lowStockCount} хувилбар бага</span>}
      </td>
      <td className={cn(table.td, table.num, "text-muted")}>{p.soldCount}</td>
      <td className={table.td}>
        <Switch checked={p.isActive} onChange={(v) => toggle("isActive", v)} label={`${p.name} идэвхтэй`} disabled={patch.isPending} />
      </td>
      <td className={table.td}>
        <Switch checked={p.isFeatured} onChange={(v) => toggle("isFeatured", v)} label={`${p.name} онцлох`} disabled={patch.isPending} />
      </td>
      <td className={cn(table.td, "text-right")}>
        <Dropdown>
          <DropdownTrigger className="inline-flex size-8 items-center justify-center rounded-full hover:bg-surface" aria-label={`${p.name} — үйлдэл`}>
            <MoreHorizontal className="size-4" />
          </DropdownTrigger>
          <DropdownContent>
            <DropdownItem asChild>
              <Link to={`/admin/products/${p.id}`}>
                <Pencil /> Засах
              </Link>
            </DropdownItem>
            <DropdownItem asChild>
              <a href={`/products/${p.slug}`} target="_blank" rel="noreferrer">
                <ExternalLink /> Дэлгүүрт харах
              </a>
            </DropdownItem>
            <DropdownSeparator />
            <DropdownItem className="text-sale [&_svg]:text-sale" onSelect={() => onDelete(p)}>
              <Trash2 /> Устгах
            </DropdownItem>
          </DropdownContent>
        </Dropdown>
      </td>
    </tr>
  );
}

export default function ProductsPage() {
  usePageTitle("Бараа");
  const [params, setParams] = useSearchParams();
  const filters: ProductFilters = {
    q: params.get("q") ?? undefined,
    categoryId: params.get("categoryId") ?? undefined,
    brandId: params.get("brandId") ?? undefined,
    status: (params.get("status") as ProductFilters["status"]) ?? "all",
    sort: (params.get("sort") as ProductFilters["sort"]) ?? "updated",
    page: Number(params.get("page") ?? 1),
  };
  const set = (patch: Partial<Record<keyof ProductFilters, string | number | undefined>>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined || v === "" || (k === "status" && v === "all") || (k === "sort" && v === "updated")) next.delete(k);
      else next.set(k, String(v));
    }
    if (!("page" in patch)) next.delete("page");
    setParams(next, { replace: true });
  };

  const { data, isPending, isFetching } = useAdminProducts(filters);
  const { data: categories } = useAdminCategories();
  const { data: brands } = useAdminBrands();
  const del = useDeleteProduct();
  const [toDelete, setToDelete] = useState<AdminProductRow | null>(null);

  return (
    <>
      <PageHeader
        title="Бараа"
        description={data ? `${data.total} бараа` : undefined}
        actions={
          <Button asChild variant="ink" size="sm">
            <Link to="/admin/products/new">
              <Plus /> Бараа нэмэх
            </Link>
          </Button>
        }
      />

      <div className="mb-3 flex gap-1 overflow-x-auto" role="tablist" aria-label="Төлөв">
        {STATUS_TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={filters.status === t.value}
            onClick={() => set({ status: t.value })}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors",
              filters.status === t.value ? "bg-ink text-canvas" : "text-muted hover:bg-canvas hover:text-ink",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <Panel bodyClassName="p-0">
        <div className="grid gap-2 border-b border-line p-3 sm:grid-cols-2 lg:grid-cols-[1fr_200px_180px_190px]">
          <SearchInput value={filters.q ?? ""} onChange={(q) => set({ q })} placeholder="Нэр, slug, SKU-аар хайх" />
          <Select className="h-10 text-sm" value={filters.categoryId ?? ""} onChange={(e) => set({ categoryId: e.target.value })} aria-label="Ангилал">
            <option value="">Бүх ангилал</option>
            {categories
              ?.filter((c) => !c.parentId)
              .map((parent) => (
                <optgroup key={parent.id} label={parent.name}>
                  <option value={parent.id}>{parent.name} (бүгд)</option>
                  {categories
                    .filter((c) => c.parentId === parent.id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </optgroup>
              ))}
          </Select>
          <Select className="h-10 text-sm" value={filters.brandId ?? ""} onChange={(e) => set({ brandId: e.target.value })} aria-label="Брэнд">
            <option value="">Бүх брэнд</option>
            {brands?.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
          <Select className="h-10 text-sm" value={filters.sort} onChange={(e) => set({ sort: e.target.value })} aria-label="Эрэмбэ">
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
        </div>

        {isPending ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : !data?.items.length ? (
          <EmptyState
            title="Бараа олдсонгүй"
            description="Шүүлтүүрээ өөрчилж үзнэ үү"
            action={
              <Button variant="outline" size="sm" onClick={() => setParams({}, { replace: true })}>
                Шүүлтүүр цэвэрлэх
              </Button>
            }
          />
        ) : (
          <div className={cn(table.wrap, isFetching && "opacity-70")}>
            <table className={table.table}>
              <thead>
                <tr>
                  <th className={table.th}>Бараа</th>
                  <th className={cn(table.th, "text-right")}>Үнэ</th>
                  <th className={cn(table.th, "text-right")}>Нөөц</th>
                  <th className={cn(table.th, "text-right")}>Зарагдсан</th>
                  <th className={table.th}>Идэвхтэй</th>
                  <th className={table.th}>Онцлох</th>
                  <th className={table.th}>
                    <span className="sr-only">Үйлдэл</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((p) => (
                  <Row key={p.id} p={p} onDelete={setToDelete} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {data && (
        <Pagination
          page={data.page}
          totalPages={data.totalPages}
          onChange={(page) => {
            set({ page });
            window.scrollTo({ top: 0 });
          }}
        />
      )}

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(v) => !v && setToDelete(null)}
        title="Барааг устгах уу?"
        description={toDelete ? `"${toDelete.name}" болон түүний хувилбар, зураг, сэтгэгдлүүд бүгд устна. Захиалгад орсон барааг устгах боломжгүй — оронд нь идэвхгүй болгоно уу.` : undefined}
        loading={del.isPending}
        onConfirm={() =>
          toDelete &&
          del.mutate(toDelete.id, {
            onSuccess: () => {
              toast.success("Бараа устгагдлаа");
              setToDelete(null);
            },
            onError: (err) => {
              toast.error(getErrorMessage(err));
              setToDelete(null);
            },
          })
        }
      />
    </>
  );
}
