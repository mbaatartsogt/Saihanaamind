import { zodResolver } from "@hookform/resolvers/zod";
import { adminCategorySchema, slugify, type AdminCategoryRow } from "@volt/shared";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { ConfirmDialog, EmptyState, ImageInput, PageHeader, Panel, Switch, SwitchField, table } from "@/components/admin/ui";
import { CATEGORY_ICONS, CategoryIcon } from "@/components/catalog/CategoryIcon";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminCategories, useCategoryCrud } from "@/features/admin/api";
import { getErrorMessage } from "@/lib/api";
import { applyServerErrors } from "@/lib/form";
import { usePageTitle } from "@/lib/usePageTitle";
import { cn } from "@/lib/utils";

type FormIn = z.input<typeof adminCategorySchema>;
type FormOut = z.output<typeof adminCategorySchema>;

const toForm = (c?: AdminCategoryRow | null, parentId?: string): FormIn => ({
  name: c?.name ?? "",
  slug: c?.slug ?? "",
  description: c?.description ?? "",
  icon: c?.icon ?? "",
  imageUrl: c?.imageUrl ?? "",
  parentId: c?.parentId ?? parentId ?? "",
  sortOrder: c?.sortOrder ?? 0,
  isActive: c?.isActive ?? true,
});

function CategoryDialog({
  open,
  onOpenChange,
  category,
  parentId,
  all,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  category: AdminCategoryRow | null;
  parentId?: string;
  all: AdminCategoryRow[];
}) {
  const { save } = useCategoryCrud();
  const { register, control, handleSubmit, reset, setValue, setError, formState } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(adminCategorySchema),
    defaultValues: toForm(category, parentId),
  });
  useEffect(() => {
    if (open) reset(toForm(category, parentId));
  }, [open, category, parentId, reset]);

  const name = useWatch({ control, name: "name" });
  useEffect(() => {
    if (!category && !formState.dirtyFields.slug && name) setValue("slug", slugify(name));
  }, [name, category, formState.dirtyFields.slug, setValue]);

  // Өөрийгөө болон өөрийн дэд ангиллыг эх болгож сонгохгүй
  const parents = all.filter((c) => !c.parentId && c.id !== category?.id);

  const onSubmit = handleSubmit(async (input) => {
    try {
      await save.mutateAsync({ id: category?.id, input });
      toast.success(category ? "Хадгалагдлаа" : "Ангилал нэмэгдлээ");
      onOpenChange(false);
    } catch (err) {
      if (!applyServerErrors(err, setError)) toast.error(getErrorMessage(err));
    }
  });

  const e = formState.errors;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={category ? "Ангилал засах" : "Шинэ ангилал"} className="sm:max-w-xl">
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Нэр" error={e.name?.message}>
              <Input {...register("name")} autoFocus />
            </Field>
            <Field label="Slug" error={e.slug?.message}>
              <Input {...register("slug")} />
            </Field>
            <Field label="Эх ангилал" optional error={e.parentId?.message}>
              <Select {...register("parentId")}>
                <option value="">— Үндсэн ангилал —</option>
                {parents.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Дараалал" error={e.sortOrder?.message} hint="Бага тоо нь эхэнд">
              <Input type="number" {...register("sortOrder")} />
            </Field>
          </div>
          <Field label="Дүрс тэмдэг" optional>
            <Controller
              control={control}
              name="icon"
              render={({ field }) => (
                <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Дүрс тэмдэг">
                  {Object.keys(CATEGORY_ICONS).map((key) => (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={field.value === key}
                      aria-label={key}
                      onClick={() => field.onChange(field.value === key ? "" : key)}
                      className={cn(
                        "flex size-10 items-center justify-center rounded-md border transition-colors",
                        field.value === key ? "border-volt bg-volt-soft text-volt" : "border-line hover:bg-surface",
                      )}
                    >
                      <CategoryIcon name={key} className="size-5" />
                    </button>
                  ))}
                </div>
              )}
            />
          </Field>
          <Field label="Тайлбар" optional error={e.description?.message}>
            <Textarea rows={2} {...register("description")} className="min-h-0" />
          </Field>
          <Controller
            control={control}
            name="imageUrl"
            render={({ field }) => (
              <div className="space-y-1.5">
                <p className="text-sm font-medium">
                  Зураг <span className="text-xs font-normal text-muted">заавал биш</span>
                </p>
                <ImageInput value={field.value} onChange={field.onChange} folder="categories" label="Зураг" aspect="aspect-[3/1]" />
              </div>
            )}
          />
          <Controller
            control={control}
            name="isActive"
            render={({ field }) => <SwitchField label="Идэвхтэй" hint="Идэвхгүй бол цэс, ангиллын хуудсанд харагдахгүй" checked={!!field.value} onChange={field.onChange} />}
          />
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

export default function CategoriesPage() {
  usePageTitle("Ангилал");
  const { data, isPending } = useAdminCategories();
  const { save, remove } = useCategoryCrud();
  const [editing, setEditing] = useState<{ category: AdminCategoryRow | null; parentId?: string } | null>(null);
  const [toDelete, setToDelete] = useState<AdminCategoryRow | null>(null);

  const roots = data?.filter((c) => !c.parentId) ?? [];
  const childrenOf = (id: string) => data?.filter((c) => c.parentId === id) ?? [];

  const toggleActive = (c: AdminCategoryRow, isActive: boolean) =>
    save.mutate(
      { id: c.id, input: { ...toForm(c), isActive } },
      { onSuccess: () => toast.success(isActive ? "Идэвхжүүллээ" : "Идэвхгүй болголоо"), onError: (err) => toast.error(getErrorMessage(err)) },
    );

  const renderRow = (c: AdminCategoryRow, depth: number) => (
    <tr key={c.id} className={cn(table.row, !c.isActive && "text-muted")}>
      <td className={table.td}>
        <div className={cn("flex items-center gap-3", depth && "pl-8")}>
          <CategoryIcon name={c.icon} className={cn("size-5 shrink-0", depth ? "text-muted" : "")} />
          <span className={cn(!depth && "font-medium")}>{c.name}</span>
        </div>
      </td>
      <td className={cn(table.td, "font-mono text-xs text-muted")}>{c.slug}</td>
      <td className={cn(table.td, table.num)}>{c.productCount}</td>
      <td className={cn(table.td, table.num, "text-muted")}>{c.sortOrder}</td>
      <td className={table.td}>
        <Switch checked={c.isActive} onChange={(v) => toggleActive(c, v)} label={`${c.name} идэвхтэй`} />
      </td>
      <td className={cn(table.td, "whitespace-nowrap text-right")}>
        {!depth && (
          <Button variant="ghost" size="sm" className="h-8 px-2.5 text-[13px]" onClick={() => setEditing({ category: null, parentId: c.id })}>
            <Plus /> Дэд
          </Button>
        )}
        <Button variant="ghost" size="icon" className="size-8" onClick={() => setEditing({ category: c })} aria-label={`${c.name} засах`}>
          <Pencil />
        </Button>
        <Button variant="ghost" size="icon" className="size-8 text-sale" onClick={() => setToDelete(c)} aria-label={`${c.name} устгах`}>
          <Trash2 />
        </Button>
      </td>
    </tr>
  );

  return (
    <>
      <PageHeader
        title="Ангилал"
        description="Дэлгүүрийн цэс, шүүлтүүрт ашиглагдана"
        actions={
          <Button variant="ink" size="sm" onClick={() => setEditing({ category: null })}>
            <Plus /> Ангилал нэмэх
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
        ) : !roots.length ? (
          <EmptyState title="Ангилал алга" />
        ) : (
          <div className={table.wrap}>
            <table className={table.table}>
              <thead>
                <tr>
                  <th className={table.th}>Нэр</th>
                  <th className={table.th}>Slug</th>
                  <th className={cn(table.th, "text-right")}>Бараа</th>
                  <th className={cn(table.th, "text-right")}>Дараалал</th>
                  <th className={table.th}>Идэвхтэй</th>
                  <th className={table.th}>
                    <span className="sr-only">Үйлдэл</span>
                  </th>
                </tr>
              </thead>
              <tbody>{roots.flatMap((r) => [renderRow(r, 0), ...childrenOf(r.id).map((c) => renderRow(c, 1))])}</tbody>
            </table>
          </div>
        )}
      </Panel>

      <CategoryDialog
        open={!!editing}
        onOpenChange={(v) => !v && setEditing(null)}
        category={editing?.category ?? null}
        parentId={editing?.parentId}
        all={data ?? []}
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(v) => !v && setToDelete(null)}
        title="Ангилал устгах уу?"
        description={toDelete ? `"${toDelete.name}". Бараатай эсвэл дэд ангилалтай ангиллыг устгах боломжгүй.` : undefined}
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
