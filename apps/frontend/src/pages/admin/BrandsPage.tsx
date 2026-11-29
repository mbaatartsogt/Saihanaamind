import { zodResolver } from "@hookform/resolvers/zod";
import { adminBrandSchema, slugify, type AdminBrandRow } from "@volt/shared";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import type { z } from "zod";
import { ConfirmDialog, EmptyState, ImageInput, PageHeader, Panel, Switch, SwitchField, table } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminBrands, useBrandCrud } from "@/features/admin/api";
import { getErrorMessage } from "@/lib/api";
import { applyServerErrors } from "@/lib/form";
import { usePageTitle } from "@/lib/usePageTitle";
import { assetUrl, cn } from "@/lib/utils";

type FormIn = z.input<typeof adminBrandSchema>;
type FormOut = z.output<typeof adminBrandSchema>;

const toForm = (b?: AdminBrandRow | null): FormIn => ({
  name: b?.name ?? "",
  slug: b?.slug ?? "",
  logoUrl: b?.logoUrl ?? "",
  isActive: b?.isActive ?? true,
});

function BrandDialog({ open, onOpenChange, brand }: { open: boolean; onOpenChange: (v: boolean) => void; brand: AdminBrandRow | null }) {
  const { save } = useBrandCrud();
  const { register, control, handleSubmit, reset, setValue, setError, formState } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(adminBrandSchema),
    defaultValues: toForm(brand),
  });
  useEffect(() => {
    if (open) reset(toForm(brand));
  }, [open, brand, reset]);
  const name = useWatch({ control, name: "name" });
  useEffect(() => {
    if (!brand && !formState.dirtyFields.slug && name) setValue("slug", slugify(name));
  }, [name, brand, formState.dirtyFields.slug, setValue]);

  const onSubmit = handleSubmit(async (input) => {
    try {
      await save.mutateAsync({ id: brand?.id, input });
      toast.success(brand ? "Хадгалагдлаа" : "Брэнд нэмэгдлээ");
      onOpenChange(false);
    } catch (err) {
      if (!applyServerErrors(err, setError)) toast.error(getErrorMessage(err));
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={brand ? "Брэнд засах" : "Шинэ брэнд"}>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Нэр" error={formState.errors.name?.message}>
              <Input {...register("name")} autoFocus />
            </Field>
            <Field label="Slug" error={formState.errors.slug?.message} hint="Хаягт: /search?brand=…">
              <Input {...register("slug")} />
            </Field>
          </div>
          <Controller
            control={control}
            name="logoUrl"
            render={({ field }) => (
              <div className="space-y-1.5">
                <p className="text-sm font-medium">
                  Лого <span className="text-xs font-normal text-muted">заавал биш</span>
                </p>
                <ImageInput value={field.value} onChange={field.onChange} folder="brands" label="Лого" aspect="aspect-[3/1]" />
              </div>
            )}
          />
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

export default function BrandsPage() {
  usePageTitle("Брэнд");
  const { data, isPending } = useAdminBrands();
  const { save, remove } = useBrandCrud();
  const [editing, setEditing] = useState<AdminBrandRow | null | undefined>(undefined);
  const [toDelete, setToDelete] = useState<AdminBrandRow | null>(null);

  return (
    <>
      <PageHeader
        title="Брэнд"
        description={
          <>
            Цэсэнд онцлох брэндийг <code className="rounded bg-canvas px-1 text-xs">SPOTLIGHT_BRANDS</code> (.env)-ээр тохируулна
          </>
        }
        actions={
          <Button variant="ink" size="sm" onClick={() => setEditing(null)}>
            <Plus /> Брэнд нэмэх
          </Button>
        }
      />
      <Panel bodyClassName="p-0">
        {isPending ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-11" />
            ))}
          </div>
        ) : !data?.length ? (
          <EmptyState title="Брэнд алга" />
        ) : (
          <div className={table.wrap}>
            <table className={cn(table.table, "min-w-[560px]")}>
              <thead>
                <tr>
                  <th className={table.th}>Брэнд</th>
                  <th className={table.th}>Slug</th>
                  <th className={cn(table.th, "text-right")}>Бараа</th>
                  <th className={table.th}>Идэвхтэй</th>
                  <th className={table.th}>
                    <span className="sr-only">Үйлдэл</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.map((b) => (
                  <tr key={b.id} className={cn(table.row, !b.isActive && "text-muted")}>
                    <td className={table.td}>
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-14 shrink-0 items-center justify-center overflow-hidden rounded bg-surface text-[11px] font-semibold">
                          {b.logoUrl ? <img src={assetUrl(b.logoUrl)} alt="" className="size-full object-contain" /> : b.name.slice(0, 3)}
                        </div>
                        <span className="font-medium">{b.name}</span>
                      </div>
                    </td>
                    <td className={cn(table.td, "font-mono text-xs text-muted")}>{b.slug}</td>
                    <td className={cn(table.td, table.num)}>
                      <Link to={`/admin/products?brandId=${b.id}`} className="hover:underline">
                        {b.productCount}
                      </Link>
                    </td>
                    <td className={table.td}>
                      <Switch
                        checked={b.isActive}
                        label={`${b.name} идэвхтэй`}
                        onChange={(isActive) =>
                          save.mutate(
                            { id: b.id, input: { ...toForm(b), isActive } },
                            { onError: (err) => toast.error(getErrorMessage(err)) },
                          )
                        }
                      />
                    </td>
                    <td className={cn(table.td, "whitespace-nowrap text-right")}>
                      <Button variant="ghost" size="icon" className="size-8" onClick={() => setEditing(b)} aria-label={`${b.name} засах`}>
                        <Pencil />
                      </Button>
                      <Button variant="ghost" size="icon" className="size-8 text-sale" onClick={() => setToDelete(b)} aria-label={`${b.name} устгах`}>
                        <Trash2 />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <BrandDialog open={editing !== undefined} onOpenChange={(v) => !v && setEditing(undefined)} brand={editing ?? null} />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(v) => !v && setToDelete(null)}
        title="Брэнд устгах уу?"
        description={toDelete ? `"${toDelete.name}". Бараатай брэндийг устгах боломжгүй.` : undefined}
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
