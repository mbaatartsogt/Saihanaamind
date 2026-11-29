import { ImagePlus, Loader2, Search, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { uploadImage, type UploadFolder } from "@/features/admin/api";
import { getErrorMessage } from "@/lib/api";
import { useDebounced } from "@/lib/useDebounced";
import { assetUrl, cn } from "@/lib/utils";

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.035em]">{title}</h1>
        {description && <p className="mt-1 text-[14px] text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({
  title,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("overflow-hidden rounded-2xl border border-line bg-canvas shadow-[0_1px_2px_rgba(16,24,40,0.04)]", className)}>
      {(title || actions) && (
        <header className="flex min-h-14 items-center justify-between gap-3 border-b border-line/80 px-5 py-3">
          {title && <h2 className="text-[15px] font-semibold tracking-[-0.01em]">{title}</h2>}
          {actions}
        </header>
      )}
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

/** Хүснэгтийн нэгдсэн загвар */
export const table = {
  wrap: "overflow-x-auto",
  table: "w-full min-w-[720px] border-collapse text-sm",
  th: "border-b border-line bg-surface/50 px-4 py-2.5 text-left text-[12px] font-medium text-muted whitespace-nowrap first:pl-5 last:pr-5",
  td: "border-b border-line/60 px-4 py-3.5 align-middle first:pl-5 last:pr-5",
  row: "transition-colors hover:bg-volt-soft/40 [&:last-child>td]:border-b-0",
  num: "text-right tabular-nums whitespace-nowrap",
};

export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-10 shrink-0 items-center rounded-full transition-colors disabled:opacity-50",
        checked ? "bg-volt" : "bg-surface-2",
      )}
    >
      <span
        className={cn(
          "inline-block size-5 rounded-full bg-white shadow-sm transition-transform",
          checked ? "translate-x-[18px]" : "translate-x-0.5",
        )}
      />
    </button>
  );
}

/** Шошготой switch (form дотор) */
export function SwitchField({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-md border border-line px-4 py-3">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {hint && <p className="mt-0.5 text-[13px] text-muted">{hint}</p>}
      </div>
      <Switch checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  className?: string;
}) {
  const [text, setText] = useState(value);
  const debounced = useDebounced(text, 300);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (debounced !== value) onChange(debounced);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  useEffect(() => setText(value), [value]);

  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
      <Input
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-10 pl-9 text-sm"
      />
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <p className="font-medium">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Устгах гэх мэт буцаах боломжгүй үйлдлийг баталгаажуулна */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmText = "Устгах",
  danger = true,
  loading,
  onConfirm,
  children,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  description?: string;
  confirmText?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  children?: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={title} description={description}>
        {children}
        <div className="mt-2 flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            Болих
          </Button>
          <Button variant={danger ? "danger" : "ink"} size="sm" loading={loading} onClick={onConfirm}>
            {confirmText}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function useUpload(folder: UploadFolder) {
  const [busy, setBusy] = useState(false);
  const run = async (files: File[]) => {
    setBusy(true);
    const urls: string[] = [];
    try {
      for (const f of files) urls.push(await uploadImage(f, folder));
    } catch (err) {
      toast.error(err instanceof Error && !("isAxiosError" in err) ? err.message : getErrorMessage(err, "Зураг оруулж чадсангүй"));
    } finally {
      setBusy(false);
    }
    return urls;
  };
  return { busy, run };
}

const ACCEPT = "image/jpeg,image/png,image/webp,image/avif,image/gif";

/** Нэг зураг (banner, брэндийн лого, ангиллын зураг) */
export function ImageInput({
  value,
  onChange,
  folder,
  label,
  aspect = "aspect-[16/7]",
  invalid,
}: {
  value: string | null | undefined;
  onChange: (url: string | null) => void;
  folder: UploadFolder;
  label: string;
  aspect?: string;
  invalid?: boolean;
}) {
  const id = useId();
  const { busy, run } = useUpload(folder);
  return (
    <div>
      <div
        className={cn(
          "relative overflow-hidden rounded-md border border-dashed bg-surface",
          invalid ? "border-sale" : "border-line",
          aspect,
        )}
      >
        {value ? (
          <>
            <img src={assetUrl(value)} alt="" className="size-full object-contain" />
            <button
              type="button"
              onClick={() => onChange(null)}
              className="absolute right-2 top-2 rounded-full bg-canvas/90 p-1.5 shadow-sm hover:bg-canvas"
              aria-label={`${label} устгах`}
            >
              <X className="size-4" />
            </button>
          </>
        ) : (
          <label htmlFor={id} className="flex size-full cursor-pointer flex-col items-center justify-center gap-1.5 text-sm text-muted hover:text-ink">
            {busy ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}
            {busy ? "Оруулж байна…" : `${label} сонгох`}
            <span className="text-xs">JPG, PNG, WEBP · 8MB хүртэл</span>
          </label>
        )}
      </div>
      <input
        id={id}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        disabled={busy}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          const [url] = await run([file]);
          if (url) onChange(url);
        }}
      />
    </div>
  );
}

/** Олон зураг (бараа): эхнийх нь үндсэн зураг, сумаар дараалал солино */
export function ImageListInput({
  images,
  onChange,
}: {
  images: { url: string; alt: string; color: string | null }[];
  onChange: (images: { url: string; alt: string; color: string | null }[]) => void;
}) {
  const id = useId();
  const { busy, run } = useUpload("products");
  const move = (from: number, to: number) => {
    if (to < 0 || to >= images.length) return;
    const next = [...images];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item!);
    onChange(next);
  };

  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5">
      {images.map((img, i) => (
        <figure key={`${img.url}-${i}`} className="group relative aspect-square overflow-hidden rounded-md border border-line bg-surface">
          <img src={assetUrl(img.url)} alt={img.alt} className="size-full object-contain p-2" />
          {i === 0 && (
            <span className="absolute left-1.5 top-1.5 rounded-full bg-ink px-2 py-0.5 text-[11px] font-medium text-canvas">Үндсэн</span>
          )}
          <div className="absolute inset-x-1.5 bottom-1.5 flex justify-between gap-1 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
            <span className="flex gap-1">
              <button type="button" className="rounded-full bg-canvas/95 px-2 py-1 text-xs shadow-sm disabled:opacity-40" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label="Өмнө нь">
                ←
              </button>
              <button
                type="button"
                className="rounded-full bg-canvas/95 px-2 py-1 text-xs shadow-sm disabled:opacity-40"
                disabled={i === images.length - 1}
                onClick={() => move(i, i + 1)}
                aria-label="Дараа нь"
              >
                →
              </button>
            </span>
            <button
              type="button"
              className="rounded-full bg-canvas/95 p-1 text-sale shadow-sm"
              onClick={() => onChange(images.filter((_, j) => j !== i))}
              aria-label="Зураг устгах"
            >
              <X className="size-3.5" />
            </button>
          </div>
        </figure>
      ))}
      {images.length < 20 && (
        <label
          htmlFor={id}
          className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed border-line text-center text-xs text-muted hover:border-muted hover:text-ink"
        >
          {busy ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}
          {busy ? "Оруулж байна…" : "Зураг нэмэх"}
        </label>
      )}
      <input
        id={id}
        type="file"
        multiple
        accept={ACCEPT}
        className="sr-only"
        disabled={busy}
        onChange={async (e) => {
          const files = [...(e.target.files ?? [])].slice(0, 20 - images.length);
          e.target.value = "";
          if (!files.length) return;
          const urls = await run(files);
          if (urls.length) onChange([...images, ...urls.map((url) => ({ url, alt: "", color: null }))]);
        }}
      />
    </div>
  );
}

/** ISO → <input type="datetime-local"> утга (орон нутгийн цагаар) */
export function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** <input type="datetime-local"> → ISO (хоосон бол null) */
export function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** % өөрчлөлт (өмнөх үетэй харьцуулсан) — жижиг шошго */
export function Delta({ current, previous }: { current: number; previous: number }) {
  if (previous === 0) return current > 0 ? <span className="text-xs text-muted">шинэ</span> : <span className="text-xs text-muted">—</span>;
  const pct = Math.round(((current - previous) / previous) * 100);
  const up = pct >= 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[12px] font-semibold tabular-nums",
        up ? "bg-success/12 text-success" : "bg-sale/12 text-sale",
      )}
      title="Өмнөх ижил хугацаатай харьцуулсан"
    >
      <span aria-hidden>{up ? "↑" : "↓"}</span>
      {Math.abs(pct)}%<span className="sr-only">{up ? " өссөн" : " буурсан"}</span>
    </span>
  );
}
