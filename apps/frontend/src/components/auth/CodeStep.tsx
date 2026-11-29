import type { ContactChannel, SendOtpResponse } from "@volt/shared";
import { ArrowLeft, Mail, MessageSquareText, RotateCw } from "lucide-react";
import { useEffect, useId, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { isCompleteCode, OtpInput } from "./OtpInput";

/** Дахин код авах хүртэлх секунд */
export function useCountdown(seconds: number, key: unknown) {
  const [end, setEnd] = useState(() => Date.now() + seconds * 1000);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setEnd(Date.now() + seconds * 1000);
    setNow(Date.now());
  }, [seconds, key]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  return Math.max(0, Math.ceil((end - now) / 1000));
}

/**
 * "Код илгээлээ" алхам — бүртгэл, нууц үг сэргээх, профайлд ижил.
 * children: кодын доор нэмэлт талбар (жишээ нь шинэ нууц үг).
 */
export function CodeStep({
  sent,
  channel,
  code,
  onCodeChange,
  onComplete,
  error,
  submitting,
  onResend,
  resending,
  onBack,
  backLabel = "Өөрчлөх",
  children,
  submitLabel,
  onSubmit,
}: {
  sent: SendOtpResponse;
  channel: ContactChannel;
  code: string;
  onCodeChange: (v: string) => void;
  /** 6 орон бөглөгдмөгц (children байхгүй бол автоматаар илгээнэ) */
  onComplete?: (v: string) => void;
  error?: string;
  submitting?: boolean;
  onResend: () => void;
  resending?: boolean;
  onBack: () => void;
  backLabel?: string;
  children?: ReactNode;
  submitLabel: string;
  onSubmit: () => void;
}) {
  const errorId = useId();
  const left = useCountdown(sent.resendInSeconds, sent);
  const Icon = channel === "phone" ? MessageSquareText : Mail;

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 rounded-xl bg-surface p-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-canvas" aria-hidden>
          <Icon className="size-5 text-volt" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] leading-relaxed">
            {channel === "phone" ? "SMS-ээр" : "Имэйлээр"} 6 оронтой код илгээлээ:{" "}
            <span className="font-semibold tabular-nums">{sent.sentTo}</span>
          </p>
          <button type="button" onClick={onBack} className="mt-0.5 inline-flex items-center gap-1 text-[13px] font-medium text-volt hover:underline">
            <ArrowLeft className="size-3.5" aria-hidden />
            {backLabel}
          </button>
        </div>
      </div>

      {sent.devCode && (
        <div className="rounded-xl border border-dashed border-warning/50 bg-warning/10 px-4 py-3 text-[13px] leading-relaxed">
          <span className="font-semibold text-warning">Туршилтын горим:</span>{" "}
          {channel === "phone" ? "SMS үйлчилгээ" : "Имэйл (SMTP)"} тохируулаагүй тул код энд харагдаж байна —{" "}
          <button type="button" className="font-semibold tabular-nums underline" onClick={() => onCodeChange(sent.devCode!)}>
            {sent.devCode}
          </button>
        </div>
      )}

      <div className="space-y-2">
        <OtpInput value={code} onChange={onCodeChange} onComplete={onComplete} invalid={!!error} disabled={submitting} describedBy={error ? errorId : undefined} />
        {error && (
          <p id={errorId} role="alert" className="text-[13px] text-sale">
            {error}
          </p>
        )}
      </div>

      {children}

      <Button type="button" size="lg" className="w-full" loading={submitting} disabled={!isCompleteCode(code)} onClick={onSubmit}>
        {submitLabel}
      </Button>

      <div className="text-center text-[14px] text-muted" aria-live="polite">
        {left > 0 ? (
          <>
            Код ирээгүй юу? <span className="tabular-nums">{left}</span> секундын дараа дахин авна
          </>
        ) : (
          <button
            type="button"
            onClick={onResend}
            disabled={resending}
            className="inline-flex items-center gap-1.5 font-medium text-volt hover:underline disabled:opacity-60"
          >
            <RotateCw className={resending ? "size-4 animate-spin" : "size-4"} aria-hidden />
            Дахин код авах
          </button>
        )}
      </div>
    </div>
  );
}
