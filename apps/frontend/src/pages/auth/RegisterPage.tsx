import { zodResolver } from "@hookform/resolvers/zod";
import { registerDetailsSchema, type ContactChannel, type RegisterDetailsInput, type SendOtpResponse } from "@volt/shared";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { ChannelTabs, useEnabledChannels } from "@/components/auth/ChannelTabs";
import { CodeStep } from "@/components/auth/CodeStep";
import { isCompleteCode } from "@/components/auth/OtpInput";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { safeRedirect } from "@/features/auth/guards";
import { useRegister, useSendOtp } from "@/features/auth/hooks";
import { getErrorCode, getErrorMessage } from "@/lib/api";
import { applyServerErrors } from "@/lib/form";
import { cooldownSeconds, isCodeError } from "@/lib/otp";
import { usePageTitle } from "@/lib/usePageTitle";
import { AuthShell } from "./AuthShell";

/**
 * Бүртгэл 2 алхамтай:
 *  1. Нэр, утас (эсвэл имэйл), нууц үг → "Код авах"
 *  2. SMS / имэйлээр ирсэн 6 оронтой код → бүртгэл үүсч шууд нэвтэрнэ
 */
export default function RegisterPage() {
  usePageTitle("Бүртгүүлэх");
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const redirect = safeRedirect(params.get("redirect"), "/account");
  const enabled = useEnabledChannels();
  const sendOtp = useSendOtp();
  const register = useRegister();

  const [sent, setSent] = useState<SendOtpResponse | null>(null);
  const [details, setDetails] = useState<RegisterDetailsInput | null>(null);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string>();

  const form = useForm<RegisterDetailsInput>({
    resolver: zodResolver(registerDetailsSchema),
    defaultValues: { channel: enabled[0] ?? "phone", name: "", phone: "", email: "", password: "" },
  });
  const { errors } = form.formState;
  const channel = (useWatch({ control: form.control, name: "channel" }) ?? "phone") as ContactChannel;
  // Тохиргоонд утас унтраалттай бол имэйл
  const activeChannel = enabled.includes(channel) ? channel : enabled[0]!;

  const takenLink = (
    <Link to={`/login${params.get("redirect") ? `?redirect=${encodeURIComponent(redirect)}` : ""}`} className="font-medium underline">
      Нэвтрэх
    </Link>
  );

  const requestCode = (values: RegisterDetailsInput) =>
    sendOtp.mutate(
      { purpose: "register", channel: values.channel, phone: values.phone, email: values.email },
      {
        onSuccess: (res) => {
          setDetails(values);
          setSent(res);
          setCode("");
          setCodeError(undefined);
        },
        onError: (err) => {
          const wait = cooldownSeconds(err);
          if (wait) {
            // Саяхан код авсан — кодоо оруулах алхам руу шилжинэ
            setDetails(values);
            setSent({ channel: values.channel, sentTo: values.channel === "phone" ? values.phone ?? "" : values.email ?? "", expiresInSeconds: 600, resendInSeconds: wait });
            return;
          }
          const c = getErrorCode(err);
          if (c === "PHONE_TAKEN" || c === "EMAIL_TAKEN") {
            form.setError(values.channel, { type: "server", message: getErrorMessage(err) });
            return;
          }
          if (!applyServerErrors(err, form.setError)) toast.error(getErrorMessage(err));
        },
      },
    );

  const onDetails = form.handleSubmit((values) => requestCode({ ...values, channel: activeChannel }));

  const finish = (value = code) => {
    if (!details || !isCompleteCode(value) || register.isPending) return;
    setCodeError(undefined);
    register.mutate(
      { ...details, code: value },
      {
        onSuccess: () => {
          toast.success("Бүртгэл амжилттай үүслээ. Тавтай морил!");
          navigate(redirect, { replace: true });
        },
        onError: (err) => {
          if (isCodeError(err)) {
            setCodeError(getErrorMessage(err));
            setCode("");
            return;
          }
          const c = getErrorCode(err);
          if (c === "PHONE_TAKEN" || c === "EMAIL_TAKEN") {
            setSent(null);
            form.setError(details.channel, { type: "server", message: getErrorMessage(err) });
            return;
          }
          toast.error(getErrorMessage(err));
        },
      },
    );
  };

  const footer = (
    <>
      Бүртгэлтэй юу?{" "}
      <Link to={`/login${params.get("redirect") ? `?redirect=${encodeURIComponent(redirect)}` : ""}`} className="font-medium text-volt hover:underline">
        Нэвтрэх
      </Link>
    </>
  );

  if (sent && details) {
    return (
      <AuthShell title="Кодоо оруулна уу" subtitle="Бүртгэлээ баталгаажуулахын тулд ирсэн кодыг оруулна уу." footer={footer}>
        <CodeStep
          sent={sent}
          channel={details.channel}
          code={code}
          onCodeChange={(v) => {
            setCode(v);
            if (codeError) setCodeError(undefined);
          }}
          onComplete={finish}
          error={codeError}
          submitting={register.isPending}
          onResend={() => requestCode(details)}
          resending={sendOtp.isPending}
          onBack={() => setSent(null)}
          backLabel={details.channel === "phone" ? "Дугаар өөрчлөх" : "Имэйл өөрчлөх"}
          submitLabel="Бүртгүүлэх"
          onSubmit={() => finish()}
        />
      </AuthShell>
    );
  }

  const fieldError = errors[activeChannel]?.message;
  const isTaken = !!fieldError && /бүртгэл үүссэн/.test(fieldError);

  return (
    <AuthShell title="Бүртгүүлэх" subtitle="Утасны дугаар эсвэл имэйлээрээ нэг минутад бүртгүүлээрэй." footer={footer}>
      <form onSubmit={onDetails} noValidate className="space-y-5">
        <ChannelTabs
          label="Бүртгүүлэх арга"
          value={activeChannel}
          onChange={(c) => {
            form.setValue("channel", c);
            form.clearErrors(["phone", "email"]);
          }}
        />
        <Field label="Нэр" error={errors.name?.message}>
          <Input autoComplete="name" placeholder="Бат-Эрдэнэ" {...form.register("name")} />
        </Field>
        {activeChannel === "phone" ? (
          <Field
            label="Утасны дугаар"
            error={isTaken ? undefined : fieldError}
            hint="Энэ дугаарт SMS-ээр баталгаажуулах код очно"
          >
            <Input type="tel" autoComplete="tel-national" inputMode="tel" placeholder="9911 2233" {...form.register("phone")} />
          </Field>
        ) : (
          <Field label="Имэйл" error={isTaken ? undefined : fieldError} hint="Энэ хаяг руу баталгаажуулах код очно">
            <Input type="email" autoComplete="email" inputMode="email" placeholder="name@example.mn" {...form.register("email")} />
          </Field>
        )}
        {isTaken && (
          <p role="alert" className="-mt-3 text-[13px] text-sale">
            {fieldError} {takenLink}
          </p>
        )}
        <Field label="Нууц үг" error={errors.password?.message} hint="Хамгийн багадаа 8 тэмдэгт, үсэг болон тоо агуулсан">
          <PasswordInput autoComplete="new-password" {...form.register("password")} />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={sendOtp.isPending}>
          Код авах
        </Button>
        <p className="text-center text-[13px] leading-relaxed text-muted">
          Бүртгүүлснээр та үйлчилгээний нөхцөл болон нууцлалын бодлогыг зөвшөөрч байна.
        </p>
      </form>
    </AuthShell>
  );
}
