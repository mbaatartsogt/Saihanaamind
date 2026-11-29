import { zodResolver } from "@hookform/resolvers/zod";
import { adminCouponSchema, formatDate, formatMNT, type AdminCouponRow } from "@volt/shared";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { ConfirmDialog, EmptyState, fromLocalInput, PageHeader, Panel, Switch, SwitchField, table, toLocalInput } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminCoupons, useCouponCrud } from "@/features/admin/api";
import { getErrorMessage } from "@/lib/api";
import { applyServerErrors } from "@/lib/form";
import { usePageTitle } from "@/lib/usePageTitle";
import { cn } from "@/lib/utils";

type FormIn = z.input<typeof adminCouponSchema>;
type FormOut = z.output<typeof adminCouponSchema>;

/** Form дээр огноог datetime-local хэлбэрээр барина, илгээхдээ ISO болгоно */
type FormValues = Omit<FormIn, "startsAt" | "expiresAt"> & { startsAt: string; expiresAt: string };

const toForm = (c?: AdminCouponRow | null): FormValues => ({
  code: c?.code ?? "",
  description: c?.description ?? "",
  type: c?.type ?? "PERCENT",
  value: c?.value ?? ("" as unknown as number),
  minOrderAmount: c?.minOrderAmount ?? 0,
  maxDiscount: c?.maxDiscount ?? "",
  usageLimit: c?.usageLimit ?? "",
  perUserLimit: c?.perUserLimit ?? "",
  startsAt: toLocalInput(c?.startsAt),
  expiresAt: toLocalInput(c?.expiresAt),
  isActive: c?.isActive ?? true,
});

const toInput = (v: FormValues): FormIn => ({ ...v, startsAt: fromLocalInput(v.startsAt), expiresAt: fromLocalInput(v.expiresAt) });

function couponState(c: AdminCouponRow): { label: string; tone: "ok" | "muted" | "warn" } {
  const now = Date.now();
  if (!c.isActive) return { label: "Идэвхгүй", tone: "muted" };
  if (c.expiresAt && new Date(c.expiresAt).getTime() <= now) return { label: "Хугацаа дууссан", tone: "muted" };
  if (c.startsAt && new Date(c.startsAt).getTime() > now) return { label: "Эхлээгүй", tone: "warn" };
  if (c.usageLimit !== null && c.usedCount >= c.usageLimit) return { label: "Дууссан", tone: "muted" };
  return { label: "Ажиллаж байна", tone: "ok" };
}

function CouponDialog({ open, onOpenChange, coupon }: { open: boolean; onOpenChange: (v: boolean) => void; coupon: AdminCouponRow | null }) {
  const { save } = useCouponCrud();
  const { register, control, handleSubmit, reset, setError, formState } = useForm<FormValues>({
    // Огноог ISO болгосны дараа shared схемээр шалгана
    resolver: async (values, ctx, opts) => {
      const r = await zodResolver(adminCouponSchema)(toInput(values) as FormIn, ctx, opts as never);
      return { values: r.values as unknown as FormValues, errors: r.errors as never };
    },
    defaultValues: toForm(coupon),
  });
  useEffect(() => {
    if (open) reset(toForm(coupon));
  }, [open, coupon, reset]);
  const type = useWatch({ control, name: "type" });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync({ id: coupon?.id, input: values as unknown as FormOut as FormIn });
      toast.success(coupon ? "Хадгалагдлаа" : "Купон нэмэгдлээ");
      onOpenChange(false);
    } catch (err) {
      if (!applyServerErrors(err, setError)) toast.error(getErrorMessage(err));
    }
  });
  const e = formState.errors;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={coupon ? "Купон засах" : "Шинэ купон"} className="sm:max-w-xl">
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Код" error={e.code?.message} hint="Хэрэглэгч сагсанд оруулна">
              <Input {...register("code")} className="font-mono uppercase" placeholder="SALE20" autoFocus />
            </Field>
            <Field label="Тайлбар" optional error={e.description?.message}>
              <Input {...register("description")} placeholder="Шинэ жилийн хямдрал" />
            </Field>
            <Field label="Төрөл">
              <Select {...register("type")}>
                <option value="PERCENT">Хувиар (%)</option>
                <option value="FIXED">Тогтмол дүн (₮)</option>
              </Select>
            </Field>
            <Field label={type === "PERCENT" ? "Хувь (1–100)" : "Хөнгөлөх дүн (₮)"} error={e.value?.message}>
              <Input type="number" inputMode="numeric" {...register("value")} />
            </Field>
            <Field label="Захиалгын доод дүн (₮)" error={e.minOrderAmount?.message}>
              <Input type="number" inputMode="numeric" {...register("minOrderAmount")} />
            </Field>
            {type === "PERCENT" && (
              <Field label="Дээд хөнгөлөлт (₮)" optional error={e.maxDiscount?.message}>
                <Input type="number" inputMode="numeric" {...register("maxDiscount")} />
              </Field>
            )}
            <Field label="Нийт ашиглах тоо" optional error={e.usageLimit?.message} hint="Хоосон бол хязгааргүй">
              <Input type="number" inputMode="numeric" {...register("usageLimit")} />
            </Field>
            <Field label="Нэг хэрэглэгч" optional error={e.perUserLimit?.message} hint="Хүн бүр хэдэн удаа">
              <Input type="number" inputMode="numeric" {...register("perUserLimit")} />
            </Field>
            <Field label="Эхлэх" optional error={e.startsAt?.message}>
              <Input type="datetime-local" {...register("startsAt")} />
            </Field>
            <Field label="Дуусах" optional error={e.expiresAt?.message}>
              <Input type="datetime-local" {...register("expiresAt")} />
            </Field>
          </div>
          <Controller control={control} name="isActive" render={({ field }) => <SwitchField label="Идэвхтэй" checked={!!field.value} onChange={field.onChange} />} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
              Болих
            </Button>
            <Button type="submit" variant="ink" size="sm" loading={save.isPending}>
              Хадгалах
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function CouponsPage() {
  usePageTitle("Купон");
  const { data, isPending } = useAdminCoupons();
  const { save, remove } = useCouponCrud();
  const [editing, setEditing] = useState<AdminCouponRow | null | undefined>(undefined);
  const [toDelete, setToDelete] = useState<AdminCouponRow | null>(null);

  return (
    <>
      <PageHeader
        title="Купон"
        description="Хөнгөлөлтийн дүнг сервер тооцоолж, захиалга бүрт нэг л удаа ашиглагдана"
        actions={
          <Button variant="ink" size="sm" onClick={() => setEditing(null)}>
            <Plus /> Купон нэмэх
          </Button>
        }
      />
      <Panel bodyClassName="p-0">
        {isPending ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : !data?.length ? (
          <EmptyState
            title="Купон алга"
            action={
              <Button variant="outline" size="sm" onClick={() => setEditing(null)}>
                Анхны купоноо үүсгэх
              </Button>
            }
          />
        ) : (
          <div className={table.wrap}>
            <table className={table.table}>
              <thead>
                <tr>
                  <th className={table.th}>Код</th>
                  <th className={table.th}>Хөнгөлөлт</th>
                  <th className={table.th}>Нөхцөл</th>
                  <th className={cn(table.th, "text-right")}>Ашигласан</th>
                  <th className={table.th}>Хугацаа</th>
                  <th className={table.th}>Төлөв</th>
                  <th className={table.th}>Идэвхтэй</th>
                  <th className={table.th}>
                    <span className="sr-only">Үйлдэл</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.map((c) => {
                  const state = couponState(c);
                  return (
                    <tr key={c.id} className={table.row}>
                      <td className={table.td}>
                        <span className="font-mono font-semibold">{c.code}</span>
                        {c.description && <span className="block text-xs text-muted">{c.description}</span>}
                      </td>
                      <td className={cn(table.td, "whitespace-nowrap")}>
                        {c.type === "PERCENT" ? `${c.value}%` : formatMNT(c.value)}
                        {c.type === "PERCENT" && c.maxDiscount && <span className="block text-xs text-muted">дээд {formatMNT(c.maxDiscount)}</span>}
                      </td>
                      <td className={cn(table.td, "text-[13px] text-muted")}>
                        {c.minOrderAmount ? `${formatMNT(c.minOrderAmount)}-өөс дээш` : "—"}
                        {c.perUserLimit && <span className="block">хүн бүр {c.perUserLimit} удаа</span>}
                      </td>
                      <td className={cn(table.td, table.num)}>
                        {c.usedCount}
                        <span className="text-muted"> / {c.usageLimit ?? "∞"}</span>
                      </td>
                      <td className={cn(table.td, "whitespace-nowrap text-[13px] tabular-nums text-muted")}>
                        {c.startsAt || c.expiresAt ? `${c.startsAt ? formatDate(c.startsAt) : "…"} – ${c.expiresAt ? formatDate(c.expiresAt) : "…"}` : "Хугацаагүй"}
                      </td>
                      <td className={table.td}>
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-1 text-xs font-semibold",
                            state.tone === "ok" && "bg-success/12 text-success",
                            state.tone === "warn" && "bg-warning/12 text-warning",
                            state.tone === "muted" && "bg-surface-2 text-muted",
                          )}
                        >
                          {state.label}
                        </span>
                      </td>
                      <td className={table.td}>
                        <Switch
                          checked={c.isActive}
                          label={`${c.code} идэвхтэй`}
                          onChange={(isActive) =>
                            save.mutate(
                              { id: c.id, input: toInput({ ...toForm(c), isActive }) },
                              { onError: (err) => toast.error(getErrorMessage(err)) },
                            )
                          }
                        />
                      </td>
                      <td className={cn(table.td, "whitespace-nowrap text-right")}>
                        <Button variant="ghost" size="icon" className="size-8" onClick={() => setEditing(c)} aria-label={`${c.code} засах`}>
                          <Pencil />
                        </Button>
                        <Button variant="ghost" size="icon" className="size-8 text-sale" onClick={() => setToDelete(c)} aria-label={`${c.code} устгах`}>
                          <Trash2 />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <CouponDialog open={editing !== undefined} onOpenChange={(v) => !v && setEditing(undefined)} coupon={editing ?? null} />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(v) => !v && setToDelete(null)}
        title="Купон устгах уу?"
        description={toDelete ? `"${toDelete.code}". Өмнөх захиалгуудад код нь хадгалагдсан хэвээр үлдэнэ. Түр зогсоох бол идэвхгүй болгоход хангалттай.` : undefined}
        loading={remove.isPending}
        onConfirm={() =>
          toDelete &&
          remove.mutate(toDelete.id, {
            onSuccess: () => toast.success("Устгагдлаа"),
            onError: (err) => toast.error(getErrorMessage(err)),
            onSettled: () => setToDelete(null),
          })
        }
      />
    </>
  );
}
