import { OTP_LENGTH } from "@volt/shared";
import { useEffect, useRef, type ClipboardEvent, type KeyboardEvent } from "react";

/** 6 орон бүгд бөглөгдсөн эсэх */
export const isCompleteCode = (v: string) => new RegExp(`^\\d{${OTP_LENGTH}}$`).test(v);
import { cn } from "@/lib/utils";

/**
 * 6 нүдтэй код оруулах талбар.
 *  - Утас SMS-ээс кодыг автоматаар санал болгоно (autocomplete="one-time-code")
 *  - Наах (paste), сумаар шилжих, Backspace-ээр өмнөх нүд рүү буцах
 *  - Бүрэн оруулмагц onComplete дуудна
 */
export function OtpInput({
  value,
  onChange,
  onComplete,
  invalid,
  disabled,
  autoFocus = true,
  describedBy,
}: {
  value: string;
  onChange: (v: string) => void;
  onComplete?: (v: string) => void;
  invalid?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  describedBy?: string;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  // Дунд нь хоосон нүд байж болно — утгад зайгаар хадгална
  const digits = Array.from({ length: OTP_LENGTH }, (_, i) => (value[i] ?? "").trim());
  const compose = (arr: string[]) => arr.map((d) => d || " ").join("").replace(/\s+$/, "");

  useEffect(() => {
    if (autoFocus) refs.current[0]?.focus();
  }, [autoFocus]);

  // Алдаа гармагц эхний нүд рүү
  useEffect(() => {
    if (invalid && value === "") refs.current[0]?.focus();
  }, [invalid, value]);

  const setAt = (start: number, chars: string) => {
    const arr = digits.slice();
    let i = start;
    for (const ch of chars) {
      if (i >= OTP_LENGTH) break;
      arr[i++] = ch;
    }
    const next = compose(arr);
    onChange(next);
    refs.current[Math.min(i, OTP_LENGTH - 1)]?.focus();
    if (isCompleteCode(next)) onComplete?.(next);
  };

  const onInput = (i: number, raw: string) => {
    const only = raw.replace(/\D/g, "");
    if (!only) return;
    setAt(i, only);
  };

  const onKeyDown = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const arr = digits.slice();
      if (arr[i]) {
        arr[i] = "";
        onChange(compose(arr));
      } else if (i > 0) {
        arr[i - 1] = "";
        onChange(compose(arr));
        refs.current[i - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && i > 0) {
      e.preventDefault();
      refs.current[i - 1]?.focus();
    } else if (e.key === "ArrowRight" && i < OTP_LENGTH - 1) {
      e.preventDefault();
      refs.current[i + 1]?.focus();
    }
  };

  const onPaste = (i: number, e: ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData("text").replace(/\D/g, "");
    if (!text) return;
    e.preventDefault();
    setAt(text.length >= OTP_LENGTH ? 0 : i, text);
  };

  return (
    <div className="flex justify-between gap-2 sm:gap-3" role="group" aria-label="Баталгаажуулах код" aria-describedby={describedBy}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={d}
          onChange={(e) => onInput(i, e.target.value)}
          onKeyDown={(e) => onKeyDown(i, e)}
          onPaste={(e) => onPaste(i, e)}
          onFocus={(e) => e.target.select()}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          pattern="[0-9]*"
          maxLength={OTP_LENGTH}
          disabled={disabled}
          aria-label={`${i + 1}-р орон`}
          aria-invalid={invalid || undefined}
          className={cn(
            "h-14 w-full min-w-0 max-w-14 rounded-lg border bg-surface text-center text-[24px] font-semibold tabular-nums text-ink caret-volt outline-none transition-colors",
            "focus:border-volt focus:ring-4 focus:ring-volt/15 disabled:opacity-60",
            invalid ? "border-sale" : d ? "border-ink/40 bg-canvas" : "border-transparent",
          )}
        />
      ))}
    </div>
  );
}
