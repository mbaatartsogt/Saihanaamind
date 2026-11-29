import { zodResolver } from "@hookform/resolvers/zod";
import { registerDetailsSchema, type ContactChannel, type RegisterDetailsInput, type SendOtpResponse } from "@volt/shared";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Pressable } from "react-native";
import { AuthLayout } from "@/components/AuthLayout";
import { ChannelSwitch, CodeField, SentInfo } from "@/components/CodeField";
import { FormField } from "@/components/FormField";
import { toast } from "@/components/Toast";
import { Button, Txt } from "@/components/ui";
import { useRegister, useSendOtp } from "@/features/auth";
import { getErrorCode, getErrorMessage } from "@/lib/api";
import { applyServerErrors } from "@/lib/form";
import { cooldownSeconds, isCodeError } from "@/lib/otp";
import { afterAuth } from "./login";

/** Бүртгэл: 1) нэр, утас/имэйл, нууц үг → код авах  2) кодоо оруулах */
export default function RegisterScreen() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const sendOtp = useSendOtp();
  const register = useRegister();
  const [sent, setSent] = useState<SendOtpResponse | null>(null);
  const [details, setDetails] = useState<RegisterDetailsInput | null>(null);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string>();

  const { control, handleSubmit, setError, setValue, clearErrors } = useForm<RegisterDetailsInput>({
    resolver: zodResolver(registerDetailsSchema),
    defaultValues: { channel: "phone", name: "", phone: "", email: "", password: "" },
  });
  const channel = (useWatch({ control, name: "channel" }) ?? "phone") as ContactChannel;

  const request = (values: RegisterDetailsInput) =>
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
            setDetails(values);
            setSent({ channel: values.channel, sentTo: (values.channel === "phone" ? values.phone : values.email) ?? "", expiresInSeconds: 600, resendInSeconds: wait });
            return;
          }
          const c = getErrorCode(err);
          if (c === "PHONE_TAKEN" || c === "EMAIL_TAKEN") setError(values.channel, { message: getErrorMessage(err) });
          else if (!applyServerErrors(err, setError)) toast.error(getErrorMessage(err));
        },
      },
    );

  const finish = (value = code) => {
    if (!details || value.length !== 6 || register.isPending) return;
    register.mutate(
      { ...details, code: value },
      {
        onSuccess: () => {
          toast.success("Бүртгэл амжилттай үүслээ");
          afterAuth(next);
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
    <Pressable onPress={() => router.replace({ pathname: "/login", params: next ? { next } : {} })} accessibilityRole="link">
      <Txt tone="muted">
        Бүртгэлтэй юу? <Txt tone="volt" style={{ fontWeight: "600" }}>Нэвтрэх</Txt>
      </Txt>
    </Pressable>
  );

  if (sent && details) {
    return (
      <AuthLayout title="Кодоо оруулна уу" subtitle="Бүртгэлээ баталгаажуулахын тулд ирсэн кодыг оруулна уу." footer={footer}>
        <SentInfo sent={sent} channel={details.channel} onResend={() => request(details)} resending={sendOtp.isPending} onUseDevCode={(c) => { setCode(c); finish(c); }} />
        <CodeField value={code} onChange={(v) => { setCode(v); setCodeError(undefined); }} onComplete={finish} error={codeError} />
        <Button title="Бүртгүүлэх" size="lg" loading={register.isPending} disabled={code.length !== 6} onPress={() => finish()} />
        <Button title={details.channel === "phone" ? "Дугаар өөрчлөх" : "Имэйл өөрчлөх"} variant="ghost" onPress={() => setSent(null)} />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Бүртгүүлэх" subtitle="Утасны дугаар эсвэл имэйлээрээ бүртгүүлээрэй." footer={footer}>
      <ChannelSwitch
        value={channel}
        onChange={(c) => {
          setValue("channel", c);
          clearErrors(["phone", "email"]);
        }}
      />
      <FormField control={control} name="name" label="Нэр" autoComplete="name" textContentType="name" />
      {channel === "phone" ? (
        <FormField control={control} name="phone" label="Утасны дугаар" hint="Энэ дугаарт SMS-ээр код очно" keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" />
      ) : (
        <FormField control={control} name="email" label="Имэйл" hint="Энэ хаяг руу код очно" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
      )}
      <FormField
        control={control}
        name="password"
        label="Нууц үг"
        hint="Дор хаяж 8 тэмдэгт, үсэг болон тоо агуулна"
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
      />
      <Button title="Код авах" size="lg" loading={sendOtp.isPending} onPress={() => void handleSubmit((v) => request({ ...v, channel }))()} />
    </AuthLayout>
  );
}
