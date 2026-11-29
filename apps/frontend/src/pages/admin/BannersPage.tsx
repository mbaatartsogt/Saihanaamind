import { zodResolver } from "@hookform/resolvers/zod";
import { adminBannerSchema, formatDate, type AdminBannerRow } from "@volt/shared";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { ConfirmDialog, EmptyState, fromLocalInput, ImageInput, PageHeader, Panel, Switch, SwitchField, toLocalInput } from "@/components/admin/ui";
import { plainTitle } from "@/components/catalog/HeroSlider";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminBanners, useBannerCrud, useReorderBanners } from "@/features/admin/api";
import { getErrorMessage } from "@/lib/api";
import { applyServerErrors } from "@/lib/form";
import { usePageTitle } from "@/lib/usePageTitle";
import { assetUrl, cn } from "@/lib/utils";

type FormIn = z.input<typeof adminBannerSchema>;
type FormValues = Omit<FormIn, "startsAt" | "endsAt"> & { startsAt: string; endsAt: string };

const POSITIONS = [
  { value: "HERO", label: "Нүүрний том slider", hint: "Нүүр хуудасны дээд хэсэгт ээлжлэн гүйнэ" },
  { value: "PROMO", label: "Сурталчилгааны жижиг banner", hint: "Нүүр хуудасны дунд хэсэгт" },
] as const;

const toForm = (b?: AdminBannerRow | null, position: "HERO" | "PROMO" = "HERO"): FormValues => ({
  title: b?.title ?? "",
  subtitle: b?.subtitle ?? "",
  imageUrl: b?.imageUrl ?? "",
  mobileImageUrl: b?.mobileImageUrl ?? "",
  linkUrl: b?.linkUrl ?? "",
  buttonText: b?.buttonText ?? "",
  position: b?.position ?? position,
  theme: b?.theme ?? "dark",
  layout: b?.layout ?? "stage",
  accent: b?.accent ?? "#f5b13d",
  sortOrder: b?.sortOrder ?? 0,
  isActive: b?.isActive ?? true,
  startsAt: toLocalInput(b?.startsAt),
  endsAt: toLocalInput(b?.endsAt),
});

const toInput = (v: FormValues): FormIn => ({ ...v, startsAt: fromLocalInput(v.startsAt), endsAt: fromLocalInput(v.endsAt) });

function scheduleLabel(b: AdminBannerRow) {
  const now = Date.now();
  if (b.endsAt && new Date(b.endsAt).getTime() <= now) return "Хугацаа дууссан";
  if (b.startsAt && new Date(b.startsAt).getTime() > now) return `${formatDate(b.startsAt)}-нд эхэлнэ`;
  if (b.endsAt) return `${formatDate(b.endsAt)} хүртэл`;
  return null;
}

function BannerDialog({
  open,
  onOpenChange,
  banner,
  position,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  banner: AdminBannerRow | null;
  position: "HERO" | "PROMO";
}) {
  const { save } = useBannerCrud();
  const { register, control, handleSubmit, reset, setError, formState } = useForm<FormValues>({
    resolver: async (values, ctx, opts) => {
      const r = await zodResolver(adminBannerSchema)(toInput(values), ctx, opts as never);
      return { values: r.values as unknown as FormValues, errors: r.errors as never };
    },
    defaultValues: toForm(banner, position),
  });
  useEffect(() => {
    if (open) reset(toForm(banner, position));
  }, [open, banner, position, reset]);

  const pos = useWatch({ control, name: "position" });
  const layout = useWatch({ control, name: "layout" });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync({ id: banner?.id, input: values as unknown as FormIn });
      toast.success(banner ? "Хадгалагдлаа" : "Banner нэмэгдлээ");
      onOpenChange(false);
    } catch (err) {
      if (!applyServerErrors(err, setError)) toast.error(getErrorMessage(err));
    }
  });
  const e = formState.errors;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={banner ? "Banner засах" : "Шинэ banner"} className="sm:max-w-2xl">
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <Controller
            control={control}
            name="imageUrl"
            render={({ field }) => (
              <div className="space-y-1.5">
                <p className="text-sm font-medium">Зураг (компьютер)</p>
                <ImageInput value={field.value} onChange={(v) => field.onChange(v ?? "")} folder="banners" label="Зураг" invalid={!!e.imageUrl} />
                {e.imageUrl?.message && <p className="text-[13px] text-sale">{e.imageUrl.message}</p>}
                <p className="text-xs text-muted">{pos === "HERO" && layout === "stage" ? "Ар талгүй PNG/WEBP бараа зураг (2400×1000 орчим)" : "2400×1050 орчим, дээд хэсэгт текст багтах зай үлдээнэ"}</p>
              </div>
            )}
          />
          <Controller
            control={control}
            name="mobileImageUrl"
            render={({ field }) => (
              <details className="rounded-md border border-line px-4 py-3" open={!!field.value}>
                <summary className="cursor-pointer text-sm font-medium">Утасны зураг (заавал биш)</summary>
                <div className="mt-3 max-w-56">
                  <ImageInput value={field.value} onChange={field.onChange} folder="banners" label="Зураг" aspect="aspect-[4/5]" />
                </div>
              </details>
            )}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Гарчиг"
              error={e.title?.message}
              className="sm:col-span-2"
              hint="Тодруулах хэсгийг [[ ]] дотор бичнэ: Black Friday — [[49%]] хүртэл хямдрал"
            >
              <Input {...register("title")} />
            </Field>
            <Field label="Дэд гарчиг" optional error={e.subtitle?.message} className="sm:col-span-2">
              <Input {...register("subtitle")} />
            </Field>
            <Field label="Холбоос" optional error={e.linkUrl?.message} hint="/search?brand=anker эсвэл https://…">
              <Input {...register("linkUrl")} />
            </Field>
            <Field label="Товчны текст" optional error={e.buttonText?.message}>
              <Input {...register("buttonText")} placeholder="Дэлгэрэнгүй" />
            </Field>
            <Field label="Байрлал">
              <Select {...register("position")}>
                {POSITIONS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </Select>
            </Field>
            {pos === "HERO" ? (
              <>
                <Field label="Загвар" hint={layout === "stage" ? "Ар талгүй (PNG) бараа зураг гэрлийн тайз дээр" : "Зураг бүтэн дэвсгэр болно"}>
                  <Select {...register("layout")}>
                    <option value="stage">Гэрлийн тайз + бараа</option>
                    <option value="cover">Бүтэн зураг</option>
                  </Select>
                </Field>
                <Field label="Тодруулах өнгө" optional error={e.accent?.message} hint="Гэрэл болон [[ ]] доторх текстийн өнгө">
                  <div className="flex gap-2">
                    <Controller
                      control={control}
                      name="accent"
                      render={({ field }) => (
                        <input
                          type="color"
                          aria-label="Өнгө сонгох"
                          value={typeof field.value === "string" && /^#[0-9a-f]{6}$/i.test(field.value) ? field.value : "#5b8cff"}
                          onChange={(ev) => field.onChange(ev.target.value)}
                          className="h-11 w-12 shrink-0 cursor-pointer rounded-md border border-line bg-canvas p-1"
                        />
                      )}
                    />
                    <Input {...register("accent")} placeholder="#f5b13d" />
                  </div>
                </Field>
              </>
            ) : (
              <Field label="Текстийн өнгө" hint="Зургийн өнгөнөөс хамаарч уншигдахуйц сонгоно">
                <Select {...register("theme")}>
                  <option value="dark">Цагаан текст (бараан зураг)</option>
                  <option value="light">Хар текст (цайвар зураг)</option>
                </Select>
              </Field>
            )}
            <Field label="Эхлэх" optional error={e.startsAt?.message}>
              <Input type="datetime-local" {...register("startsAt")} />
            </Field>
            <Field label="Дуусах" optional error={e.endsAt?.message} hint={pos === "HERO" ? "30 хоногоос бага үлдвэл тоолуур гарна" : undefined}>
              <Input type="datetime-local" {...register("endsAt")} />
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

export default function BannersPage() {
  usePageTitle("Banner");
  const { data, isPending } = useAdminBanners();
  const { save, remove } = useBannerCrud();
  const reorder = useReorderBanners();
  const [editing, setEditing] = useState<{ banner: AdminBannerRow | null; position: "HERO" | "PROMO" } | null>(null);
  const [toDelete, setToDelete] = useState<AdminBannerRow | null>(null);

  const move = (list: AdminBannerRow[], from: number, to: number) => {
    const ids = list.map((b) => b.id);
    const [id] = ids.splice(from, 1);
    ids.splice(to, 0, id!);
    reorder.mutate(ids, { onError: (err) => toast.error(getErrorMessage(err)) });
  };

  return (
    <>
      <PageHeader title="Banner" description="Дарааллыг сумаар солино. Өөрчлөлт нүүр хуудсанд 1 минутын дотор харагдана." />
      {isPending ? (
        <Skeleton className="h-96 rounded-lg" />
      ) : (
        <div className="space-y-6">
          {POSITIONS.map((pos) => {
            const list = (data ?? []).filter((b) => b.position === pos.value);
            return (
              <Panel
                key={pos.value}
                title={pos.label}
                actions={
                  <Button variant="outline" size="sm" onClick={() => setEditing({ banner: null, position: pos.value })}>
                    <Plus /> Нэмэх
                  </Button>
                }
                bodyClassName="p-0"
              >
                <p className="border-b border-line px-5 py-2.5 text-[13px] text-muted">{pos.hint}</p>
                {list.length === 0 ? (
                  <EmptyState title="Banner алга" />
                ) : (
                  <ol>
                    {list.map((b, i) => {
                      const schedule = scheduleLabel(b);
                      return (
                        <li key={b.id} className={cn("flex items-center gap-4 border-b border-line/70 px-5 py-3 last:border-0", !b.isActive && "opacity-60")}>
                          <div className="flex flex-col">
                            <Button variant="ghost" size="icon" className="size-7" disabled={i === 0 || reorder.isPending} onClick={() => move(list, i, i - 1)} aria-label={`${b.title} дээш`}>
                              <ArrowUp />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-7"
                              disabled={i === list.length - 1 || reorder.isPending}
                              onClick={() => move(list, i, i + 1)}
                              aria-label={`${b.title} доош`}
                            >
                              <ArrowDown />
                            </Button>
                          </div>
                          <div className="aspect-[16/7] w-36 shrink-0 overflow-hidden rounded-md bg-surface sm:w-48">
                            <img src={assetUrl(b.imageUrl)} alt="" loading="lazy" className="size-full object-cover" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">{plainTitle(b.title)}</p>
                            {b.subtitle && <p className="truncate text-sm text-muted">{b.subtitle}</p>}
                            <p className="mt-1 truncate text-xs text-muted">
                              {b.linkUrl ?? "Холбоосгүй"}
                              {schedule && <span className="ml-2 text-warning">· {schedule}</span>}
                            </p>
                          </div>
                          <Switch
                            checked={b.isActive}
                            label={`${b.title} идэвхтэй`}
                            onChange={(isActive) =>
                              save.mutate({ id: b.id, input: toInput({ ...toForm(b), isActive }) }, { onError: (err) => toast.error(getErrorMessage(err)) })
                            }
                          />
                          <div className="flex shrink-0">
                            <Button variant="ghost" size="icon" className="size-8" onClick={() => setEditing({ banner: b, position: b.position })} aria-label={`${b.title} засах`}>
                              <Pencil />
                            </Button>
                            <Button variant="ghost" size="icon" className="size-8 text-sale" onClick={() => setToDelete(b)} aria-label={`${b.title} устгах`}>
                              <Trash2 />
                            </Button>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </Panel>
            );
          })}
        </div>
      )}
      <BannerDialog
        open={!!editing}
        onOpenChange={(v) => !v && setEditing(null)}
        banner={editing?.banner ?? null}
        position={editing?.position ?? "HERO"}
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(v) => !v && setToDelete(null)}
        title="Banner устгах уу?"
        description={toDelete?.title}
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
