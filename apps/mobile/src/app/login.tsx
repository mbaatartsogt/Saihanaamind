import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, type LoginInput } from "@volt/shared";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { useForm } from "react-hook-form";
import { Pressable, View } from "react-native";
import { AuthLayout } from "@/components/AuthLayout";
import { FormField } from "@/components/FormField";
import { toast } from "@/components/Toast";
import { Button, Txt } from "@/components/ui";
import { useLogin } from "@/features/auth";
import { getErrorMessage } from "@/lib/api";
import { applyServerErrors } from "@/lib/form";

/** Нэвтэрсний дараа хаашаа явах (зөвхөн аппын дотоод зам) */
export function afterAuth(next: string | undefined) {
  if (router.canGoBack()) router.back();
  if (next && next.startsWith("/") && !next.startsWith("//")) router.push(next as Href);
}

export default function LoginScreen() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const login = useLogin();
  const { control, handleSubmit, setError } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { login: "", password: "" },
  });

  const onSubmit = handleSubmit((values) =>
    login.mutate(values, {
      onSuccess: (user) => {
        toast.success(`Тавтай морил, ${user.name.split(/\s+/)[0]}`);
        afterAuth(next);
      },
      onError: (err) => {
        if (!applyServerErrors(err, setError)) toast.error(getErrorMessage(err));
      },
    }),
  );

  return (
    <AuthLayout
      title="Нэвтрэх"
      subtitle="Захиалгаа хянах, бараа хадгалахын тулд нэвтэрнэ үү."
      footer={
        <Pressable onPress={() => router.replace({ pathname: "/register", params: next ? { next } : {} })} accessibilityRole="link">
          <Txt tone="muted">
            Бүртгэлгүй юу? <Txt tone="volt" style={{ fontWeight: "600" }}>Бүртгүүлэх</Txt>
          </Txt>
        </Pressable>
      }
    >
      <FormField control={control} name="login" label="Имэйл эсвэл утасны дугаар" placeholder="9911 2233" autoCapitalize="none" autoComplete="username" textContentType="username" />
      <View>
        <FormField
          control={control}
          name="password"
          label="Нууц үг"
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          onSubmitEditing={() => void onSubmit()}
          returnKeyType="go"
        />
        <Pressable onPress={() => router.push("/forgot-password")} style={{ alignSelf: "flex-end", marginTop: 10 }} accessibilityRole="link">
          <Txt variant="small" tone="volt" style={{ fontWeight: "600" }}>
            Нууц үгээ мартсан уу?
          </Txt>
        </Pressable>
      </View>
      <Button title="Нэвтрэх" size="lg" loading={login.isPending} onPress={() => void onSubmit()} />
    </AuthLayout>
  );
}
