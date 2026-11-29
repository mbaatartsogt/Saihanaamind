import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAdjustStock } from "@/features/admin/api";
import { getErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";

/** Нөөц нэмэх / хасах / тодорхой тоо болгох жижиг цонх */
export function StockAdjust({ variantId, current, label }: { variantId: string; current: number; label: string }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"add" | "set">("add");
  const [value, setValue] = useState("");
  const adjust = useAdjustStock();
  const n = Number(value);
  const valid = value.trim() !== "" && Number.isInteger(n) && (mode === "set" ? n >= 0 : n !== 0 && current + n >= 0);
  const result = mode === "add" ? current + (Number.isInteger(n) ? n : 0) : n;

  const submit = () => {
    if (!valid) return;
    adjust.mutate(
      { variantId, mode, value: n },
      {
        onSuccess: (v) => {
          toast.success(`Нөөц: ${v.stock}`);
          setOpen(false);
          setValue("");
        },
        onError: (err) => toast.error(getErrorMessage(err)),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-line hover:bg-surface"
        aria-label={`${label} — нөөц засах`}
      >
        <Plus className="size-4" />
      </DialogTrigger>
      <DialogContent title="Нөөц засах" description={`${label} · одоогийн нөөц ${current}`} className="sm:max-w-sm">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="space-y-4"
        >
          <div role="radiogroup" aria-label="Төрөл" className="grid grid-cols-2 rounded-full bg-surface p-1">
            {(
              [
                ["add", "Нэмэх / хасах"],
                ["set", "Тоо оноох"],
              ] as const
            ).map(([m, text]) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mode === m}
                onClick={() => setMode(m)}
                className={cn("rounded-full py-1.5 text-sm font-medium", mode === m ? "bg-canvas shadow-sm" : "text-muted")}
              >
                {text}
              </button>
            ))}
          </div>
          <Field label={mode === "add" ? "Тоо (хасах бол -5 гэх мэт)" : "Шинэ нөөц"} hint={valid ? `Шинэ нөөц: ${result}` : undefined}>
            <Input type="number" inputMode="numeric" autoFocus value={value} onChange={(e) => setValue(e.target.value)} />
          </Field>
          <Button type="submit" variant="ink" className="w-full" disabled={!valid} loading={adjust.isPending}>
            Хадгалах
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
