import { emailSchema, phoneSchema, type ContactChannel, type SendOtpResponse } from "@volt/shared";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useSendContactCode, useVerifyContact } from "@/features/auth/hooks";
import { getErrorMessage } from "@/lib/api";
import { cooldownSeconds, isCodeError } from "@/lib/otp";
import { CodeStep } from "./CodeStep";
import { isCompleteCode } from "./OtpInput";

/**
 * Профайлаас утас / имэйл нэмэх, солих, баталгаажуулах.
 * initial — одоогийн утга (баталгаажаагүй бол шууд код авна).
 */
export function ContactDialog({
  open,
  onOpenChange,
  channel,
  initial,
  mode,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  channel: ContactChannel;
  initial: string;
  mode: "add" | "change" | "verify";
}) {
  const send = useSendContactCode();
  const verify = useVerifyContact();
  const [value, setValue] = useState(initial);
  const [valueError, setValueError] = useState<string>();
  const [sent, setSent] = useState<SendOtpResponse | null>(null);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string>();

  const phone = channel === "phone";
  const noun = phone ? "утасны дугаар" : "имэйл хаяг";
  const title =
    mode === "verify" ? (phone ? "Утсаа баталгаажуулах" : "Имэйлээ баталгаажуулах") : mode === "add" ? (phone ? "Утас нэмэх" : "Имэйл нэмэх") : phone ? "Утас солих" : "Имэйл солих";

  const reset = () => {
    setValue(initial);
    setValueError(undefined);
    setSent(null);
    setCode("");
    setCodeError(undefined);
  };

  const request = () => {
    const parsed = (phone ? phoneSchema : emailSchema).safeParse(value);
    if (!parsed.success) {
      setValueError(parsed.error.issues[0]?.message);
      return;
    }
    setValueError(undefined);
    send.mutate(
      { channel, [channel]: parsed.data },
      {
        onSuccess: (res) => {
          setValue(parsed.data);
          setSent(res);
          setCode("");
          setCodeError(undefined);
        },
        onError: (err) => {
          const wait = cooldownSeconds(err);
          if (wait) {
            setValue(parsed.data);
            setSent({ channel, sentTo: parsed.data, expiresInSeconds: 600, resendInSeconds: wait });
            return;
          }
          setValueError(getErrorMessage(err));
        },
      },
    );
  };

  const confirm = (c = code) => {
    if (!isCompleteCode(c) || verify.isPending) return;
    verify.mutate(
      { channel, [channel]: value, code: c },
      {
        onSuccess: () => {
          toast.success(phone ? "Утасны дугаар баталгаажлаа" : "Имэйл хаяг баталгаажлаа");
          onOpenChange(false);
          reset();
        },
        onError: (err) => {
          if (isCodeError(err)) {
            setCodeError(getErrorMessage(err));
            setCode("");
          } else toast.error(getErrorMessage(err));
        },
      },
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (!v) reset();
      }}
    >
      <DialogContent
        title={title}
        description={sent ? undefined : `Шинэ ${noun} рүү 6 оронтой баталгаажуулах код илгээнэ.`}
      >
        {sent ? (
          <CodeStep
            sent={sent}
            channel={channel}
            code={code}
            onCodeChange={(v) => {
              setCode(v);
              if (codeError) setCodeError(undefined);
            }}
            onComplete={confirm}
            error={codeError}
            submitting={verify.isPending}
            onResend={request}
            resending={send.isPending}
            onBack={() => setSent(null)}
            submitLabel="Баталгаажуулах"
            onSubmit={() => confirm()}
          />
        ) : (
          <form
            noValidate
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              request();
            }}
          >
            <Field label={phone ? "Утасны дугаар" : "Имэйл"} error={valueError}>
              <Input
                autoFocus
                type={phone ? "tel" : "email"}
                inputMode={phone ? "tel" : "email"}
                autoComplete={phone ? "tel-national" : "email"}
                placeholder={phone ? "9911 2233" : "name@example.mn"}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  if (valueError) setValueError(undefined);
                }}
              />
            </Field>
            <Button type="submit" size="lg" className="w-full" loading={send.isPending}>
              Код авах
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
