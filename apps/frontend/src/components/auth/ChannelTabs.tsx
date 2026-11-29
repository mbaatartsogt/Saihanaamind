import type { ContactChannel } from "@volt/shared";
import { Mail, Smartphone } from "lucide-react";
import { useRef, type KeyboardEvent } from "react";
import { useAuthChannels } from "@/features/auth/hooks";
import { cn } from "@/lib/utils";

const OPTIONS: { value: ContactChannel; label: string; icon: typeof Mail }[] = [
  { value: "phone", label: "Утасны дугаар", icon: Smartphone },
  { value: "email", label: "Имэйл", icon: Mail },
];

/** Утас эсвэл имэйл сонгох — SMS/SMTP тохируулаагүй сувгийг нууна */
export function useEnabledChannels(): ContactChannel[] {
  const { data } = useAuthChannels();
  if (!data) return ["phone", "email"];
  const list = OPTIONS.map((o) => o.value).filter((c) => data[c]);
  return list.length ? list : ["email"];
}

export function ChannelTabs({ value, onChange, label }: { value: ContactChannel; onChange: (c: ContactChannel) => void; label: string }) {
  const enabled = useEnabledChannels();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const options = OPTIONS.filter((o) => enabled.includes(o.value));
  if (options.length < 2) return null;

  const onKey = (e: KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (i + (e.key === "ArrowRight" ? 1 : -1) + options.length) % options.length;
    onChange(options[next]!.value);
    refs.current[next]?.focus();
  };

  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-2 gap-1 rounded-xl bg-surface p-1">
      {options.map((o, i) => {
        const active = o.value === value;
        const Icon = o.icon;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKey(e, i)}
            className={cn(
              "flex h-10 items-center justify-center gap-2 rounded-lg text-[14px] font-medium transition-colors",
              active ? "bg-canvas text-ink shadow-sm ring-1 ring-black/[0.04] dark:ring-white/[0.06]" : "text-muted hover:text-ink",
            )}
          >
            <Icon className="size-4" aria-hidden />
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
