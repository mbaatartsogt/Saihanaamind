import { zodResolver } from "@hookform/resolvers/zod";
import { passwordSchema, sendOtpSchema, type ContactChannel, type SendOtpInput, type SendOtpResponse } from "@volt/shared";
import { router } from "expo-router";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { AuthLayout } from "@/components/AuthLayout";
import { ChannelSwitch, CodeField, SentInfo } from "@/components/CodeField";
import { FormField } from "@/components/FormField";
import { toast } from "@/components/Toast";
import { Button, Field, Input } from "@/components/ui";
import { useResetPassword, useSendOtp } from "@/features/auth";
import { getErrorMessage } from "@/lib/api";
import { applyServerErrors } from "@/lib/form";
import { cooldownSeconds, isCodeError } from "@/lib/otp";

/** Нууц үг сэргээх: утас/имэйл → код + шинэ нууц үг */
export default function ForgotPasswordScreen() {
  const sendOtp = useSendOtp();
  const reset = useResetPassword();
  const [sent, setSent] = useState<SendOtpResponse | null>(null);
  const [target, setTarget] = useState<SendOtpInput | null>(null);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string>();
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string>();

  const { control, handleSubmit, setError, setValue, clearErrors } = useForm<SendOtpInput>({
    resolver: zodResolver(sendOtpSchema),
    defaultValues: { purpose: "reset", channel: "phone", phone: "", email: "" },
  });
  const channel = (useWatch({ control, name: "channel" }) ?? "phone") as ContactChannel;

  const request = (values: SendOtpInput) =>
    sendOtp.mutate(values, {
      onSuccess: (res) => {
        setTarget(values);
        setSent(res);
        setCode("");
      },
      onError: (err) => {
        const wait = cooldownSeconds(err);
        if (wait) {
          setTarget(values);
          setSent({ channel: values.channel, sentTo: (values.channel === "phone" ? values.phone : values.email) ?? "", expiresInSeconds: 600, resendInSeconds: wait });
          return;
        }
        if (!applyServerErrors(err, setError)) toast.error(getErrorMessage(err));
      },
    });

  const submit = () => {
    if (!target) return;
    const pw = passwordSchema.safeParse(password);
    if (!pw.success) return setPasswordError(pw.error.issues[0]?.message);
    reset.mutate(
      { channel: target.channel, phone: target.phone, email: target.email, code, password },
      {
        onSuccess: () => {
          toast.success("Нууц үг шинэчлэгдлээ. Шинэ нууц үгээрээ нэвтэрнэ үү.");
          router.replace("/login");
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

  if (sent && target) {
    return (
      <AuthLayout title="Шинэ нууц үг" subtitle="Ирсэн кодоо оруулаад шинэ нууц үгээ тохируулна уу.">
        <SentInfo sent={sent} channel={target.channel} onResend={() => request(target)} resending={sendOtp.isPending} onUseDevCode={setCode} />
        <CodeField value={code} onChange={(v) => { setCode(v); setCodeError(undefined); }} error={codeError} />
        <Field label="Шинэ нууц үг" error={passwordError} hint="Дор хаяж 8 тэмдэгт, үсэг болон тоо агуулна">
          <Input
            value={password}
            onChangeText={(t) => {
              setPassword(t);
              setPasswordError(undefined);
            }}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            invalid={!!passwordError}
            accessibilityLabel="Шинэ нууц үг"
          />
        </Field>
        <Button title="Нууц үг шинэчлэх" size="lg" loading={reset.isPending} disabled={code.length !== 6} onPress={submit} />
        <Button title="Буцах" variant="ghost" onPress={() => setSent(null)} />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Нууц үг сэргээх" subtitle="Бүртгэлтэй утас эсвэл имэйлээ оруулбал баталгаажуулах код илгээнэ.">
      <ChannelSwitch
        value={channel}
        onChange={(c) => {
          setValue("channel", c);
          clearErrors(["phone", "email"]);
        }}
      />
      {channel === "phone" ? (
        <FormField control={control} name="phone" label="Утасны дугаар" keyboardType="phone-pad" autoComplete="tel" />
      ) : (
        <FormField control={control} name="email" label="Имэйл" keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      )}
      <Button title="Код авах" size="lg" loading={sendOtp.isPending} onPress={() => void handleSubmit((v) => request({ ...v, purpose: "reset", channel }))()} />
    </AuthLayout>
  );
}
