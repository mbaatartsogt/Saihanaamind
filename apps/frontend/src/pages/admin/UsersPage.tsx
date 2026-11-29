import { formatDate, formatMNT, formatPhone, type AdminUserRow, type Role } from "@volt/shared";
import { MoreHorizontal, ShieldCheck, ShieldOff, UserCheck, UserX } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { ConfirmDialog, EmptyState, PageHeader, Panel, SearchInput, table } from "@/components/admin/ui";
import { Pagination } from "@/components/catalog/Pagination";
import { Dropdown, DropdownContent, DropdownItem, DropdownTrigger } from "@/components/ui/dropdown";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminUsers, usePatchUser } from "@/features/admin/api";
import { useAdminMe } from "@/features/admin/auth";
import { getErrorMessage } from "@/lib/api";
import { usePageTitle } from "@/lib/usePageTitle";
import { cn } from "@/lib/utils";

type Action = { user: AdminUserRow; patch: { isActive?: boolean; role?: Role }; title: string; description: string; confirm: string };

export default function UsersPage() {
  usePageTitle("Хэрэглэгч");
  const { data: me } = useAdminMe();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const role = (params.get("role") as Role | null) ?? undefined;
  const page = Number(params.get("page") ?? 1);
  const { data, isPending, isFetching } = useAdminUsers({ q: q || undefined, role, page });
  const patch = usePatchUser();
  const [action, setAction] = useState<Action | null>(null);

  const set = (p: Record<string, string | undefined>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(p)) (v ? next.set(k, v) : next.delete(k));
    if (!("page" in p)) next.delete("page");
    setParams(next, { replace: true });
  };

  return (
    <>
      <PageHeader title="Хэрэглэгч" description={data ? `${data.total} бүртгэл` : undefined} />
      <div className="mb-3 flex gap-1" role="tablist" aria-label="Эрх">
        {([undefined, "CUSTOMER", "ADMIN"] as const).map((r) => (
          <button
            key={r ?? "all"}
            type="button"
            role="tab"
            aria-selected={role === r}
            onClick={() => set({ role: r })}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors",
              role === r ? "bg-ink text-canvas" : "text-muted hover:bg-canvas hover:text-ink",
            )}
          >
            {r === undefined ? "Бүгд" : r === "ADMIN" ? "Админ" : "Худалдан авагч"}
          </button>
        ))}
      </div>
      <Panel bodyClassName="p-0">
        <div className="border-b border-line p-3">
          <SearchInput value={q} onChange={(v) => set({ q: v || undefined })} placeholder="Нэр, имэйл, утсаар хайх" className="max-w-md" />
        </div>
        {isPending ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : !data?.items.length ? (
          <EmptyState title="Хэрэглэгч олдсонгүй" />
        ) : (
          <div className={cn(table.wrap, isFetching && "opacity-70")}>
            <table className={table.table}>
              <thead>
                <tr>
                  <th className={table.th}>Хэрэглэгч</th>
                  <th className={table.th}>Утас</th>
                  <th className={table.th}>Эрх</th>
                  <th className={cn(table.th, "text-right")}>Захиалга</th>
                  <th className={cn(table.th, "text-right")}>Нийт худалдан авалт</th>
                  <th className={table.th}>Бүртгүүлсэн</th>
                  <th className={table.th}>
                    <span className="sr-only">Үйлдэл</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((u) => {
                  const self = u.id === me?.id;
                  return (
                    <tr key={u.id} className={cn(table.row, !u.isActive && "text-muted")}>
                      <td className={table.td}>
                        <span className="font-medium">{u.name}</span>
                        {!u.isActive && <span className="ml-2 rounded-full bg-sale/12 px-2 py-0.5 text-[11px] font-semibold text-sale">Хаагдсан</span>}
                        <span className="block text-xs text-muted">{u.email ?? formatPhone(u.phone)}</span>
                      </td>
                      <td className={cn(table.td, "tabular-nums text-muted")}>{u.phone ? formatPhone(u.phone) : "—"}</td>
                      <td className={table.td}>
                        {u.role === "ADMIN" ? (
                          <span className="rounded-full bg-volt-soft px-2.5 py-1 text-xs font-semibold text-volt">Админ</span>
                        ) : (
                          <span className="text-[13px] text-muted">Худалдан авагч</span>
                        )}
                      </td>
                      <td className={cn(table.td, table.num)}>
                        {u.orderCount ? (
                          <Link to={`/admin/orders?q=${encodeURIComponent(u.email ?? u.phone ?? u.name)}`} className="hover:underline">
                            {u.orderCount}
                          </Link>
                        ) : (
                          0
                        )}
                      </td>
                      <td className={cn(table.td, table.num)}>{formatMNT(u.totalSpent)}</td>
                      <td className={cn(table.td, "tabular-nums text-muted")}>{formatDate(u.createdAt)}</td>
                      <td className={cn(table.td, "text-right")}>
                        {self ? (
                          <span className="text-xs text-muted">Та</span>
                        ) : (
                          <Dropdown>
                            <DropdownTrigger className="inline-flex size-8 items-center justify-center rounded-full hover:bg-surface" aria-label={`${u.name} — үйлдэл`}>
                              <MoreHorizontal className="size-4" />
                            </DropdownTrigger>
                            <DropdownContent>
                              {u.isActive ? (
                                <DropdownItem
                                  className="text-sale [&_svg]:text-sale"
                                  onSelect={() =>
                                    setAction({
                                      user: u,
                                      patch: { isActive: false },
                                      title: "Бүртгэл хаах уу?",
                                      description: `${u.name} нэвтэрч чадахгүй болж, бүх төхөөрөмжөөс гарна. Захиалгын түүх хадгалагдана.`,
                                      confirm: "Хаах",
                                    })
                                  }
                                >
                                  <UserX /> Бүртгэл хаах
                                </DropdownItem>
                              ) : (
                                <DropdownItem onSelect={() => patch.mutate({ id: u.id, isActive: true }, { onSuccess: () => toast.success("Бүртгэл нээгдлээ"), onError: (e) => toast.error(getErrorMessage(e)) })}>
                                  <UserCheck /> Бүртгэл нээх
                                </DropdownItem>
                              )}
                              {u.role === "CUSTOMER" ? (
                                <DropdownItem
                                  onSelect={() =>
                                    setAction({
                                      user: u,
                                      patch: { role: "ADMIN" },
                                      title: "Админ эрх олгох уу?",
                                      description: `${u.name} бараа, захиалга, хэрэглэгчийг бүрэн удирдах эрхтэй болно.`,
                                      confirm: "Эрх олгох",
                                    })
                                  }
                                >
                                  <ShieldCheck /> Админ болгох
                                </DropdownItem>
                              ) : (
                                <DropdownItem
                                  onSelect={() =>
                                    setAction({
                                      user: u,
                                      patch: { role: "CUSTOMER" },
                                      title: "Админ эрх хасах уу?",
                                      description: `${u.name} энгийн хэрэглэгч болж, дахин нэвтрэх шаардлагатай.`,
                                      confirm: "Эрх хасах",
                                    })
                                  }
                                >
                                  <ShieldOff /> Админ эрх хасах
                                </DropdownItem>
                              )}
                            </DropdownContent>
                          </Dropdown>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => set({ page: String(p) })} />}
      <ConfirmDialog
        open={!!action}
        onOpenChange={(v) => !v && setAction(null)}
        title={action?.title ?? ""}
        description={action?.description}
        confirmText={action?.confirm}
        danger={action?.patch.isActive === false || action?.patch.role === "ADMIN"}
        loading={patch.isPending}
        onConfirm={() =>
          action &&
          patch.mutate(
            { id: action.user.id, ...action.patch },
            {
              onSuccess: () => toast.success("Хадгалагдлаа"),
              onError: (err) => toast.error(getErrorMessage(err)),
              onSettled: () => setAction(null),
            },
          )
        }
      />
    </>
  );
}
