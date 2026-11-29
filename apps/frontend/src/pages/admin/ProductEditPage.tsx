import { zodResolver } from "@hookform/resolvers/zod";
import {
  adminProductSchema,
  discountPercent,
  formatMNT,
  slugify,
  type AdminProductDetail,
  type AdminProductParsed,
} from "@volt/shared";
import { ArrowLeft, Check, ChevronDown, Circle, Copy, ExternalLink, Plus, Trash2 } from "lucide-react";
import { forwardRef, useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { Controller, useFieldArray, useForm, useWatch, type Control, type UseFormRegister } from "react-hook-form";
import { Link, useBlocker, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import type { z } from "zod";
import { ConfirmDialog, ImageListInput, SwitchField } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminBrands, useAdminCategories, useAdminProduct, useSaveProduct } from "@/features/admin/api";
import { getErrorMessage } from "@/lib/api";
import { applyServerErrors } from "@/lib/form";
import { usePageTitle } from "@/lib/usePageTitle";
import { cn } from "@/lib/utils";
import { StockAdjust } from "./StockAdjust";

type FormIn = z.input<typeof adminProductSchema>;
type Variant = NonNullable<FormIn["variants"]>[number];
type FieldErrors = Record<string, { message?: string } | undefined> | undefined;

const DEFAULT_VARIANT_NAME = "Үндсэн";

const emptyVariant = (name = DEFAULT_VARIANT_NAME): Variant => ({
  sku: "",
  name,
  color: "",
  colorHex: "",
  storage: "",
  ram: "",
  price: "" as unknown as number,
  salePrice: "",
  stock: "" as unknown as number,
  lowStockThreshold: 5,
  isActive: true,
});

const EMPTY: FormIn = {
  name: "",
  slug: "",
  shortDescription: "",
  description: "",
  categoryId: "",
  brandId: "",
  isActive: true,
  isFeatured: false,
  keywords: "",
  metaTitle: "",
  metaDescription: "",
  variants: [emptyVariant()],
  images: [],
  specs: [],
};

/** API-ийн барааг form-ын утга болгоно. stockBase — зэрэгцээ борлуулалтыг дарж бичихгүйн тулд */
function toForm(p: AdminProductDetail): FormIn {
  return {
    name: p.name,
    slug: p.slug,
    shortDescription: p.shortDescription ?? "",
    description: p.description,
    categoryId: p.categoryId,
    brandId: p.brandId,
    isActive: p.isActive,
    isFeatured: p.isFeatured,
    keywords: p.keywords,
    metaTitle: p.metaTitle ?? "",
    metaDescription: p.metaDescription ?? "",
    variants: p.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      name: v.name,
      color: v.color ?? "",
      colorHex: v.colorHex ?? "",
      storage: v.storage ?? "",
      ram: v.ram ?? "",
      price: v.price,
      salePrice: v.salePrice ?? "",
      stock: v.stock,
      stockBase: v.stock,
      lowStockThreshold: v.lowStockThreshold,
      isActive: v.isActive,
    })),
    images: p.images,
    specs: p.specs,
  };
}

// ───────────── Бүтэц ─────────────

/** Дугаартай алхам — form-ыг дээрээс доош дарааллаар бөглөнө */
function Step({
  n,
  title,
  description,
  optional,
  actions,
  children,
}: {
  n: number;
  title: string;
  description?: string;
  optional?: boolean;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-lg border border-line bg-canvas" aria-labelledby={`step-${n}`}>
      <header className="flex items-start gap-3 px-5 pb-1 pt-5">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ink text-[13px] font-semibold text-canvas" aria-hidden>
          {n}
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={`step-${n}`} className="text-[16px] font-semibold leading-7">
            {title}
            {optional && <span className="ml-2 text-xs font-normal text-muted">заавал биш</span>}
          </h2>
          {description && <p className="text-[13px] text-muted">{description}</p>}
        </div>
        {actions}
      </header>
      <div className="p-5 pt-4">{children}</div>
    </section>
  );
}

/** Ховор хэрэглэгдэх талбаруудыг нууна */
function More({ label, children, defaultOpen }: { label: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted hover:text-ink"
      >
        <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden />
        {label}
      </button>
      {open && <div className="mt-3">{children}</div>}
    </div>
  );
}

/**
 * ₮ тэмдэгтэй тоон оролт. Field-ээс ирэх id, aria-* нь input дээр очно (wrapper дээр биш).
 */
const MoneyInput = forwardRef<HTMLInputElement, ComponentProps<typeof Input>>(function MoneyInput({ className, ...props }, ref) {
  return (
    <div className="relative">
      <Input ref={ref} type="number" inputMode="numeric" min={0} placeholder="0" {...props} className={cn("pr-8 tabular-nums", className)} />
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted" aria-hidden>
        ₮
      </span>
    </div>
  );
});

// ───────────── Үнэ, нөөц ─────────────

/** Үнэ / хямдрал / нөөц — нэг хувилбартай үед шууд, олон хувилбартай үед мөр бүрт */
function PriceFields({
  index,
  control,
  register,
  errors,
  compact,
}: {
  index: number;
  control: Control<FormIn>;
  register: UseFormRegister<FormIn>;
  errors: FieldErrors;
  compact?: boolean;
}) {
  const v = useWatch({ control, name: `variants.${index}` });
  const price = Number(v?.price) || 0;
  const sale = v?.salePrice === "" || v?.salePrice == null ? null : Number(v.salePrice);
  const pct = sale !== null && sale > 0 && sale < price ? discountPercent(price, sale) : 0;
  const stockDelta = v?.id && v.stockBase !== undefined && v.stock !== "" ? Number(v.stock) - Number(v.stockBase) : 0;
  const err = (k: string) => errors?.[k]?.message;

  return (
    <div className={cn("grid gap-3", compact ? "grid-cols-3" : "sm:grid-cols-3")}>
      <Field label="Үнэ" error={err("price")}>
        <MoneyInput {...register(`variants.${index}.price`)} />
      </Field>
      <Field label={compact ? "Хямдрал" : "Хямдарсан үнэ"} optional={!compact} error={err("salePrice")} hint={pct ? `${pct}% хямдрал · ${formatMNT(sale)}` : compact ? undefined : "Хямдралгүй бол хоосон"}>
        <MoneyInput {...register(`variants.${index}.salePrice`)} />
      </Field>
      <Field
        label={compact ? "Нөөц" : "Нөөц (ширхэг)"}
        error={err("stock")}
        hint={stockDelta ? `Хадгалахад ${stockDelta > 0 ? "+" : ""}${stockDelta}` : compact ? undefined : "Агуулахад байгаа тоо"}
      >
        <Input type="number" inputMode="numeric" min={0} placeholder="0" className="tabular-nums" {...register(`variants.${index}.stock`)} />
      </Field>
    </div>
  );
}

/** Ховор талбарууд: өнгө, багтаамж, барааны код, сануулга */
function VariantDetails({
  index,
  control,
  register,
  errors,
  multi,
}: {
  index: number;
  control: Control<FormIn>;
  register: UseFormRegister<FormIn>;
  errors: FieldErrors;
  multi: boolean;
}) {
  const v = useWatch({ control, name: `variants.${index}` });
  const err = (k: string) => errors?.[k]?.message;
  return (
    <div className="grid gap-3 rounded-md bg-surface/60 p-4 sm:grid-cols-2 lg:grid-cols-3">
      {multi && (
        <>
          <div className="flex items-start gap-2">
            <Field label="Өнгө" optional error={err("color")} className="min-w-0 flex-1">
              <Input {...register(`variants.${index}.color`)} placeholder="Хар" />
            </Field>
            <Controller
              control={control}
              name={`variants.${index}.colorHex`}
              render={({ field }) => (
                <input
                  type="color"
                  aria-label="Өнгөний дугуй (бараан дээр харагдана)"
                  title="Бараан дээр харагдах өнгө"
                  value={typeof field.value === "string" && /^#[0-9a-f]{6}$/i.test(field.value) ? field.value : "#1d1d1f"}
                  onChange={(e) => field.onChange(e.target.value)}
                  className="mt-[26px] h-11 w-12 shrink-0 cursor-pointer rounded-md border border-line bg-canvas p-1"
                />
              )}
            />
          </div>
          <Field label="Багтаамж" optional error={err("storage")}>
            <Input {...register(`variants.${index}.storage`)} placeholder="256GB, 10000mAh" />
          </Field>
          <Field label="RAM" optional error={err("ram")}>
            <Input {...register(`variants.${index}.ram`)} placeholder="8GB" />
          </Field>
        </>
      )}
      <Field label="Барааны код (SKU)" error={err("sku")} hint="Хоосон бол автоматаар үүснэ">
        <Input {...register(`variants.${index}.sku`)} className="uppercase" />
      </Field>
      <Field label="Нөөц дуусах сануулга" error={err("lowStockThreshold")} hint="Үүнээс цөөн болбол анхааруулна">
        <Input type="number" inputMode="numeric" min={0} {...register(`variants.${index}.lowStockThreshold`)} />
      </Field>
      <div className="flex items-end gap-3">
        {v?.id && (
          <div className="flex items-center gap-2 pb-2.5 text-[13px] text-muted">
            <StockAdjust variantId={v.id} current={Number(v.stockBase ?? 0)} label={v.name ?? "Хувилбар"} />
            Нөөц шууд засах
          </div>
        )}
        {multi && (
          <Controller
            control={control}
            name={`variants.${index}.isActive`}
            render={({ field }) => (
              <label className="flex items-center gap-2 pb-2.5 text-[13px]">
                <input type="checkbox" checked={!!field.value} onChange={(e) => field.onChange(e.target.checked)} className="size-4 accent-[var(--volt)]" />
                Энэ сонголтыг зарна
              </label>
            )}
          />
        )}
      </div>
    </div>
  );
}

/** Олон сонголттой үеийн нэг мөр */
function VariantRow({
  index,
  control,
  register,
  errors,
  onRemove,
  onDuplicate,
}: {
  index: number;
  control: Control<FormIn>;
  register: UseFormRegister<FormIn>;
  errors: FieldErrors;
  onRemove: () => void;
  onDuplicate: () => void;
}) {
  const [open, setOpen] = useState(false);
  const active = useWatch({ control, name: `variants.${index}.isActive` });
  const hasHiddenError = !!(errors?.sku || errors?.color || errors?.colorHex || errors?.lowStockThreshold);

  return (
    <li className={cn("rounded-md border border-line p-3 sm:p-4", active === false && "opacity-60")}>
      <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)_auto] sm:grid-cols-[minmax(0,1fr)_auto]">
        <Field label={`Сонголт ${index + 1}`} error={errors?.name?.message}>
          <Input {...register(`variants.${index}.name`)} placeholder="Хар / 256GB" />
        </Field>
        <div className="sm:col-span-2 xl:col-span-1 xl:col-start-2 xl:row-start-1">
          <PriceFields index={index} control={control} register={register} errors={errors} compact />
        </div>
        <div className="flex gap-1 sm:row-start-1 sm:col-start-2 sm:pt-[26px] xl:col-start-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={cn("size-11", (open || hasHiddenError) && "bg-surface", hasHiddenError && "text-sale")}
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label="Өнгө, код гэх мэт дэлгэрэнгүй"
            title="Дэлгэрэнгүй"
          >
            <ChevronDown className={cn("transition-transform", open && "rotate-180")} />
          </Button>
          <Button type="button" variant="ghost" size="icon" className="size-11" onClick={onDuplicate} aria-label="Хуулж шинэ сонголт нэмэх" title="Хуулах">
            <Copy />
          </Button>
          <Button type="button" variant="ghost" size="icon" className="size-11 text-sale" onClick={onRemove} aria-label="Сонголт устгах" title="Устгах">
            <Trash2 />
          </Button>
        </div>
      </div>
      {(open || hasHiddenError) && (
        <div className="mt-3">
          <VariantDetails index={index} control={control} register={register} errors={errors} multi />
        </div>
      )}
    </li>
  );
}

// ───────────── Бэлэн эсэх ─────────────

function Readiness({ items }: { items: { label: string; done: boolean }[] }) {
  const left = items.filter((i) => !i.done).length;
  return (
    <div>
      <p className="text-sm font-semibold">{left === 0 ? "Нийтлэхэд бэлэн" : `${left} зүйл дутуу`}</p>
      <ul className="mt-3 space-y-2">
        {items.map((i) => (
          <li key={i.label} className={cn("flex items-center gap-2 text-sm", i.done ? "text-ink" : "text-muted")}>
            {i.done ? (
              <span className="flex size-5 items-center justify-center rounded-full bg-success text-white">
                <Check className="size-3" strokeWidth={3} aria-hidden />
              </span>
            ) : (
              <Circle className="size-5 text-line" aria-hidden />
            )}
            <span>
              {i.label}
              <span className="sr-only">{i.done ? " — бөглөсөн" : " — дутуу"}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ───────────── Хуудас ─────────────

export default function ProductEditPage() {
  const { id } = useParams();
  const isNew = !id || id === "new";
  const productId = isNew ? undefined : id;
  const navigate = useNavigate();
  const { data: product, isPending: loading, error } = useAdminProduct(productId);
  const { data: categories } = useAdminCategories();
  const { data: brands } = useAdminBrands();
  const save = useSaveProduct(productId);
  usePageTitle(isNew ? "Шинэ бараа" : (product?.name ?? "Бараа засах"));

  const form = useForm<FormIn, unknown, AdminProductParsed>({
    resolver: zodResolver(adminProductSchema),
    defaultValues: EMPTY,
    mode: "onBlur",
  });
  const { register, control, handleSubmit, reset, setValue, getValues, formState, setError } = form;
  const { errors, isDirty, isSubmitting, dirtyFields } = formState;

  const variants = useFieldArray({ control, name: "variants" });
  const specs = useFieldArray({ control, name: "specs" });
  const [optionsMode, setOptionsMode] = useState(false);
  const multi = optionsMode || variants.fields.length > 1;

  // Засварлах үед ачаалсан барааг form-д
  const loadedFor = useRef<string | null>(null);
  useEffect(() => {
    if (product && loadedFor.current !== product.id) {
      reset(toForm(product));
      loadedFor.current = product.id;
      setOptionsMode(product.variants.length > 1);
    }
  }, [product, reset]);

  // Шинэ бараа: нэрнээс хаяг (slug) автоматаар (гараар засаагүй бол)
  const [name, slugValue, categoryId, brandId, images, firstPrice] = useWatch({
    control,
    name: ["name", "slug", "categoryId", "brandId", "images", "variants.0.price"],
  });
  useEffect(() => {
    if (isNew && !dirtyFields.slug && name) setValue("slug", slugify(name));
  }, [name, isNew, dirtyFields.slug, setValue]);

  // Хадгалаагүй өөрчлөлттэй гарах гэвэл анхааруулна
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => isDirty && !isSubmitting && !save.isPending && currentLocation.pathname !== nextLocation.pathname,
  );
  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  /** Хоосон SKU-д давхцахгүй код автоматаар оноох */
  const fillMissingSkus = () => {
    const base = (getValues("slug") || slugify(getValues("name") || "")).toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 28) || "SKU";
    const list = getValues("variants") ?? [];
    const used = new Set(list.map((v) => String(v.sku ?? "").trim().toUpperCase()).filter(Boolean));
    list.forEach((v, i) => {
      if (String(v.sku ?? "").trim()) return;
      let n = i + 1;
      let sku = list.length === 1 ? base : `${base}-${n}`;
      while (used.has(sku)) sku = `${base}-${++n}`;
      used.add(sku);
      setValue(`variants.${i}.sku`, sku, { shouldDirty: true });
    });
    // Ганц хувилбартай бол нэрийг автоматаар
    if (list.length === 1 && !String(list[0]?.name ?? "").trim()) setValue("variants.0.name", DEFAULT_VARIANT_NAME);
  };

  const submitValid = handleSubmit(
    async (values) => {
      try {
        const saved = await save.mutateAsync(values);
        reset(toForm(saved));
        loadedFor.current = saved.id;
        toast.success(isNew ? "Бараа нэмэгдлээ" : "Хадгалагдлаа");
        if (isNew) navigate(`/admin/products/${saved.id}`, { replace: true });
      } catch (err) {
        if (!applyServerErrors(err, setError)) toast.error(getErrorMessage(err));
        else toast.error(getErrorMessage(err, "Улаанаар тэмдэглэсэн талбаруудыг засна уу"));
      }
    },
    () => toast.error("Улаанаар тэмдэглэсэн талбаруудыг засна уу"),
  );
  const onSubmit = (e: React.FormEvent) => {
    fillMissingSkus();
    return submitValid(e);
  };

  if (!isNew && error) {
    return (
      <div className="py-20 text-center">
        <p className="font-medium">Бараа олдсонгүй</p>
        <Button asChild variant="outline" size="sm" className="mt-4">
          <Link to="/admin/products">Бараа руу буцах</Link>
        </Button>
      </div>
    );
  }

  if (!isNew && loading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-96 rounded-lg" />
      </div>
    );
  }

  const variantErrors = errors.variants as unknown as FieldErrors[] | undefined;
  const specErrors = errors.specs as unknown as FieldErrors[] | undefined;
  const advancedError = !!(errors.slug || errors.keywords || errors.metaTitle || errors.metaDescription);

  const readiness = [
    { label: "Нэр", done: String(name ?? "").trim().length >= 2 },
    { label: "Ангилал", done: !!categoryId },
    { label: "Брэнд", done: !!brandId },
    { label: "Зураг", done: (images?.length ?? 0) > 0 },
    { label: "Үнэ", done: Number(firstPrice) > 0 },
  ];

  const startOptions = () => {
    // Анхны хувилбарыг "Үндсэн" нэртэй байсан бол нэр өгүүлэхээр хоосолно
    if (getValues("variants.0.name") === DEFAULT_VARIANT_NAME) setValue("variants.0.name", "", { shouldDirty: true });
    setOptionsMode(true);
    if (variants.fields.length === 1) variants.append(emptyVariant(""));
  };

  const saveLabel = isNew ? "Бараа нэмэх" : "Хадгалах";

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Button asChild variant="ghost" size="icon" aria-label="Бараа руу буцах">
          <Link to="/admin/products">
            <ArrowLeft />
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[24px] font-semibold tracking-[-0.03em]">{isNew ? "Шинэ бараа нэмэх" : product?.name}</h1>
          {isNew ? (
            <p className="text-sm text-muted">4 алхмыг дарааллаар нь бөглөөд "Бараа нэмэх"-ийг дарна.</p>
          ) : (
            product && (
              <p className="text-sm text-muted">
                {product.soldCount} ширхэг зарагдсан · {product.orderCount} захиалгад орсон
              </p>
            )
          )}
        </div>
        {!isNew && product && (
          <Button asChild variant="outline" size="sm">
            <a href={`/products/${product.slug}`} target="_blank" rel="noreferrer">
              <ExternalLink /> Дэлгүүрт харах
            </a>
          </Button>
        )}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-4">
          {/* 1 */}
          <Step n={1} title="Нэр, ангилал" description="Худалдан авагч хайхдаа эдгээрийг харна">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Барааны нэр" error={errors.name?.message} className="sm:col-span-2">
                <Input {...register("name")} placeholder="Жишээ: Anker Nano Power Bank 10000mAh" autoFocus={isNew} />
              </Field>
              <Field label="Ангилал" error={errors.categoryId?.message}>
                <Select {...register("categoryId")}>
                  <option value="">Сонгоно уу</option>
                  {categories
                    ?.filter((c) => !c.parentId)
                    .map((parent) => (
                      <optgroup key={parent.id} label={parent.name}>
                        <option value={parent.id}>{parent.name}</option>
                        {categories
                          .filter((c) => c.parentId === parent.id)
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              — {c.name}
                            </option>
                          ))}
                      </optgroup>
                    ))}
                </Select>
              </Field>
              <Field label="Брэнд" error={errors.brandId?.message}>
                <Select {...register("brandId")}>
                  <option value="">Сонгоно уу</option>
                  {brands?.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field
                label="Нэг өгүүлбэр тайлбар"
                optional
                error={errors.shortDescription?.message}
                hint="Барааны картан дээр нэрний доор гарна"
                className="sm:col-span-2"
              >
                <Input {...register("shortDescription")} placeholder="Жишээ: 30W хурдан цэнэглэлттэй, халаасны хэмжээтэй" />
              </Field>
              <Field label="Дэлгэрэнгүй тайлбар" error={errors.description?.message} className="sm:col-span-2">
                <Textarea rows={5} {...register("description")} placeholder="Барааны онцлог, давуу тал, хайрцагт юу ордог гэх мэт" />
              </Field>
            </div>
          </Step>

          {/* 2 */}
          <Step n={2} title="Зураг" description="Эхний зураг нүүр зураг болно. Сумаар дарааллыг сольж болно.">
            <Controller
              control={control}
              name="images"
              render={({ field }) => (
                <ImageListInput
                  images={(field.value ?? []).map((i) => ({ url: i.url, alt: i.alt ?? "", color: i.color ?? null }))}
                  onChange={field.onChange}
                />
              )}
            />
            {errors.images?.message && <p className="mt-2 text-[13px] text-sale">{errors.images.message}</p>}
          </Step>

          {/* 3 */}
          <Step
            n={3}
            title="Үнэ, нөөц"
            description={multi ? "Сонголт бүр өөрийн үнэ, нөөцтэй" : "Өнгө, хэмжээгээр ялгаатай бол доороос сонголт нэмнэ"}
          >
            {(errors.variants?.root?.message || errors.variants?.message) && (
              <p className="mb-3 text-[13px] text-sale">{errors.variants?.root?.message ?? errors.variants?.message}</p>
            )}

            {!multi ? (
              <div className="space-y-4">
                <PriceFields index={0} control={control} register={register} errors={variantErrors?.[0]} />
                <More label="Барааны код, нөөцийн сануулга" defaultOpen={!!(variantErrors?.[0]?.sku || variantErrors?.[0]?.lowStockThreshold)}>
                  <VariantDetails index={0} control={control} register={register} errors={variantErrors?.[0]} multi={false} />
                </More>
                <div className="rounded-md border border-dashed border-line p-4">
                  <p className="text-sm font-medium">Өөр өөр өнгө, хэмжээтэй юу?</p>
                  <p className="mt-0.5 text-[13px] text-muted">Жишээ нь: Хар / Цагаан, 128GB / 256GB — тус бүр өөр үнэ, нөөцтэй байж болно.</p>
                  <Button type="button" variant="outline" size="sm" className="mt-3" onClick={startOptions}>
                    <Plus /> Сонголт нэмэх
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <ol className="space-y-3">
                  {variants.fields.map((f, i) => (
                    <VariantRow
                      key={f.id}
                      index={i}
                      control={control}
                      register={register}
                      errors={variantErrors?.[i]}
                      onRemove={() => {
                        if (variants.fields.length === 1) return;
                        variants.remove(i);
                        if (variants.fields.length === 2) {
                          // Нэг л үлдвэл энгийн горимд буцна
                          setOptionsMode(false);
                          if (!String(getValues("variants.0.name") ?? "").trim()) setValue("variants.0.name", DEFAULT_VARIANT_NAME);
                        }
                      }}
                      onDuplicate={() => {
                        const { id: _id, stockBase: _b, ...copy } = getValues(`variants.${i}`);
                        variants.insert(i + 1, { ...copy, name: "", sku: "", stock: "" as unknown as number });
                      }}
                    />
                  ))}
                </ol>
                <Button type="button" variant="outline" size="sm" onClick={() => variants.append(emptyVariant(""))}>
                  <Plus /> Сонголт нэмэх
                </Button>
              </div>
            )}
          </Step>

          {/* 4 */}
          <Step
            n={4}
            title="Техникийн үзүүлэлт"
            optional
            description="Бараа харьцуулах, шүүхэд ашиглагдана"
            actions={
              specs.fields.length > 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => specs.append({ group: getValues(`specs.${specs.fields.length - 1}.group`) ?? "Ерөнхий", key: "", value: "" })}
                >
                  <Plus /> Мөр
                </Button>
              ) : undefined
            }
          >
            {specs.fields.length === 0 ? (
              <Button type="button" variant="outline" size="sm" onClick={() => specs.append({ group: "Ерөнхий", key: "", value: "" })}>
                <Plus /> Үзүүлэлт нэмэх
              </Button>
            ) : (
              <div className="space-y-2">
                <div className="hidden grid-cols-[150px_1fr_1.4fr_40px] gap-2 text-xs text-muted sm:grid">
                  <span>Бүлэг</span>
                  <span>Үзүүлэлт</span>
                  <span>Утга</span>
                </div>
                {specs.fields.map((f, i) => (
                  <div key={f.id} className="grid grid-cols-2 gap-2 border-b border-line/70 pb-2 sm:grid-cols-[150px_1fr_1.4fr_40px] sm:border-0 sm:pb-0">
                    <Input aria-label="Бүлэг" {...register(`specs.${i}.group`)} aria-invalid={!!specErrors?.[i]?.group || undefined} className="h-10 text-sm" placeholder="Батарей" />
                    <Input aria-label="Үзүүлэлт" {...register(`specs.${i}.key`)} aria-invalid={!!specErrors?.[i]?.key || undefined} className="h-10 text-sm" placeholder="Багтаамж" />
                    <Input aria-label="Утга" {...register(`specs.${i}.value`)} aria-invalid={!!specErrors?.[i]?.value || undefined} className="h-10 text-sm" placeholder="10000mAh" />
                    <Button type="button" variant="ghost" size="icon" className="size-10 text-sale" onClick={() => specs.remove(i)} aria-label="Мөр устгах">
                      <Trash2 />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Step>

          {/* Нэмэлт */}
          <section className="rounded-lg border border-line bg-canvas px-5 py-4">
            <More label="Нэмэлт тохиргоо: хаяг, хайлтын үг, SEO" defaultOpen={advancedError}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Хуудасны хаяг" error={errors.slug?.message} hint={`/products/${slugValue || "…"} — нэрнээс автоматаар`} className="sm:col-span-2">
                  <Input {...register("slug")} />
                </Field>
                <Field label="Хайлтын нэмэлт үг" optional error={errors.keywords?.message} hint="Хүмүүс өөрөөр бичиж хайж болох үгс: анкер, павербанк" className="sm:col-span-2">
                  <Input {...register("keywords")} />
                </Field>
                <Field label="Google-д харагдах гарчиг" optional error={errors.metaTitle?.message}>
                  <Input {...register("metaTitle")} placeholder="Хоосон бол барааны нэр" />
                </Field>
                <Field label="Google-д харагдах тайлбар" optional error={errors.metaDescription?.message}>
                  <Input {...register("metaDescription")} placeholder="Хоосон бол товч тайлбар" />
                </Field>
              </div>
            </More>
          </section>
        </div>

        {/* Баруун тал: төлөв + бэлэн эсэх + хадгалах */}
        <aside className="space-y-4 xl:sticky xl:top-20 xl:self-start">
          <div className="rounded-lg border border-line bg-canvas p-5">
            <Readiness items={readiness} />
            <Button type="submit" variant="ink" className="mt-5 w-full" loading={save.isPending} disabled={!isNew && !isDirty}>
              {saveLabel}
            </Button>
            {!isNew && !isDirty && <p className="mt-2 text-center text-xs text-muted">Өөрчлөлт хийгээгүй байна</p>}
          </div>
          <div className="space-y-2 rounded-lg border border-line bg-canvas p-3">
            <Controller
              control={control}
              name="isActive"
              render={({ field }) => (
                <SwitchField label="Дэлгүүрт харуулах" hint="Унтраавал худалдан авагчид харагдахгүй" checked={!!field.value} onChange={field.onChange} />
              )}
            />
            <Controller
              control={control}
              name="isFeatured"
              render={({ field }) => <SwitchField label="Нүүр хуудсанд онцлох" checked={!!field.value} onChange={field.onChange} />}
            />
          </div>
        </aside>
      </div>

      {/* Утсан дээр: доод хэсэгт байнга харагдах хадгалах товч */}
      <div className="sticky bottom-0 z-20 -mx-4 mt-6 border-t border-line bg-canvas/95 px-4 py-3 backdrop-blur xl:hidden">
        <Button type="submit" variant="ink" className="w-full" loading={save.isPending} disabled={!isNew && !isDirty}>
          {saveLabel}
        </Button>
      </div>

      <ConfirmDialog
        open={blocker.state === "blocked"}
        onOpenChange={(v) => !v && blocker.reset?.()}
        title="Хадгалаагүй өөрчлөлт байна"
        description="Гарвал хийсэн өөрчлөлтүүд устна."
        confirmText="Хадгалахгүй гарах"
        onConfirm={() => blocker.proceed?.()}
      />
    </form>
  );
}
