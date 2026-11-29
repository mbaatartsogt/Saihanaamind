import { zodResolver } from "@hookform/resolvers/zod";
import { passwordSchema, sendOtpSchema, type ContactChannel, type SendOtpInput, type SendOtpResponse } from "@volt/shared";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ChannelTabs, useEnabledChannels } from "@/components/auth/ChannelTabs";
import { CodeStep } from "@/components/auth/CodeStep";
import { isCompleteCode } from "@/components/auth/OtpInput";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { useResetPassword, useSendOtp } from "@/features/auth/hooks";
import { getErrorMessage } from "@/lib/api";
import { applyServerErrors } from "@/lib/form";
import { cooldownSeconds, isCodeError } from "@/lib/otp";
import { usePageTitle } from "@/lib/usePageTitle";
import { AuthShell } from "./AuthShell";

/** Нууц үг сэргээх: утас/имэйл → код + шинэ нууц үг */
export default function ForgotPasswordPage() {
  usePageTitle("Нууц үг сэргээх");
  const navigate = useNavigate();
  const enabled = useEnabledChannels();
  const sendOtp = useSendOtp();
  const reset = useResetPassword();

  const [sent, setSent] = useState<SendOtpResponse | null>(null);
  const [target, setTarget] = useState<SendOtpInput | null>(null);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string>();
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string>();

  const form = useForm<SendOtpInput>({
    resolver: zodResolver(sendOtpSchema),
    defaultValues: { purpose: "reset", channel: enabled[0] ?? "phone", phone: "", email: "" },
  });
  const { errors } = form.formState;
  const channel = (useWatch({ control: form.control, name: "channel" }) ?? "phone") as ContactChannel;
  const activeChannel = enabled.includes(channel) ? channel : enabled[0]!;

  const request = (values: SendOtpInput) =>
    sendOtp.mutate(values, {
      onSuccess: (res) => {
        setTarget(values);
        setSent(res);
        setCode("");
        setCodeError(undefined);
      },
      onError: (err) => {
        const wait = cooldownSeconds(err);
        if (wait) {
          setTarget(values);
          setSent({ channel: values.channel, sentTo: (values.channel === "phone" ? values.phone : values.email) ?? "", expiresInSeconds: 600, resendInSeconds: wait });
          return;
        }
        if (!applyServerErrors(err, form.setError)) toast.error(getErrorMessage(err));
      },
    });

  const onRequest = form.handleSubmit((values) => request({ ...values, purpose: "reset", channel: activeChannel }));

  const submit = () => {
    if (!target) return;
    const pw = passwordSchema.safeParse(password);
    if (!pw.success) {
      setPasswordError(pw.error.issues[0]?.message);
      return;
    }
    setPasswordError(undefined);
    reset.mutate(
      { channel: target.channel, phone: target.phone, email: target.email, code, password },
      {
        onSuccess: () => {
          toast.success("Нууц үг шинэчлэгдлээ. Шинэ нууц үгээрээ нэвтэрнэ үү.");
          const login = target.channel === "phone" ? target.phone : target.email;
          navigate(`/login?login=${encodeURIComponent(login ?? "")}`, { replace: true });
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

  const footer = (
    <>
      Нууц үгээ санасан уу?{" "}
      <Link to="/login" className="font-medium text-volt hover:underline">
        Нэвтрэх
      </Link>
    </>
  );

  if (sent && target) {
    return (
      <AuthShell title="Шинэ нууц үг" subtitle="Ирсэн кодоо оруулаад шинэ нууц үгээ тохируулна уу." footer={footer}>
        <CodeStep
          sent={sent}
          channel={target.channel}
          code={code}
          onCodeChange={(v) => {
            setCode(v);
            if (codeError) setCodeError(undefined);
          }}
          error={codeError}
          submitting={reset.isPending}
          onResend={() => request(target)}
          resending={sendOtp.isPending}
          onBack={() => setSent(null)}
          submitLabel="Нууц үг шинэчлэх"
          onSubmit={submit}
        >
          <Field label="Шинэ нууц үг" error={passwordError} hint="Хамгийн багадаа 8 тэмдэгт, үсэг болон тоо агуулсан">
            <PasswordInput
              autoComplete="new-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (passwordError) setPasswordError(undefined);
              }}
              onKeyDown={(e) => e.key === "Enter" && isCompleteCode(code) && submit()}
            />
          </Field>
        </CodeStep>
        <p className="mt-4 text-center text-[13px] text-muted">
          Хэрэв энэ {target.channel === "phone" ? "дугаараар" : "хаягаар"} бүртгэл байгаа бол код очно.
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Нууц үг сэргээх" subtitle="Бүртгэлтэй утас эсвэл имэйлээ оруулбал баталгаажуулах код илгээнэ." footer={footer}>
      <form onSubmit={onRequest} noValidate className="space-y-5">
        <ChannelTabs
          label="Сэргээх арга"
          value={activeChannel}
          onChange={(c) => {
            form.setValue("channel", c);
            form.clearErrors(["phone", "email"]);
          }}
        />
        {activeChannel === "phone" ? (
          <Field label="Утасны дугаар" error={errors.phone?.message}>
            <Input type="tel" autoComplete="tel-national" inputMode="tel" placeholder="9911 2233" {...form.register("phone")} />
          </Field>
        ) : (
          <Field label="Имэйл" error={errors.email?.message}>
            <Input type="email" autoComplete="email" inputMode="email" placeholder="name@example.mn" {...form.register("email")} />
          </Field>
        )}
        <Button type="submit" size="lg" className="w-full" loading={sendOtp.isPending}>
          Код авах
        </Button>
      </form>
    </AuthShell>
  );
}
