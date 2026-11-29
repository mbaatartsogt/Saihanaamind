import { zodResolver } from "@hookform/resolvers/zod";
import { changePasswordSchema, formatPhone, updateProfileSchema, type ChangePasswordInput, type UpdateProfileInput } from "@volt/shared";
import { Redirect } from "expo-router";
import { useForm } from "react-hook-form";
import { KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FormField } from "@/components/FormField";
import { toast } from "@/components/Toast";
import { Button, Card, Loading, Txt } from "@/components/ui";
import { useChangePassword, useMe, useUpdateProfile } from "@/features/auth";
import { getErrorMessage } from "@/lib/api";
import { applyServerErrors } from "@/lib/form";
import { useTheme } from "@/lib/theme";

export default function ProfileScreen() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { data: user, isPending } = useMe();
  const update = useUpdateProfile();
  const changePw = useChangePassword();

  const profile = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    values: { name: user?.name ?? "" },
  });
  const pw = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "" },
  });

  if (isPending) return <Loading />;
  if (!user) return <Redirect href={{ pathname: "/login", params: { next: "/profile" } }} />;

  const saveProfile = profile.handleSubmit((v) =>
    update.mutate(v, {
      onSuccess: () => toast.success("Мэдээлэл хадгалагдлаа"),
      onError: (e) => {
        if (!applyServerErrors(e, profile.setError)) toast.error(getErrorMessage(e));
      },
    }),
  );

  const savePassword = pw.handleSubmit((v) =>
    changePw.mutate(v, {
      onSuccess: (msg) => {
        toast.success(msg);
        pw.reset();
      },
      onError: (e) => {
        if (!applyServerErrors(e, pw.setError)) toast.error(getErrorMessage(e));
      },
    }),
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.canvas }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 40, gap: 16 }} keyboardShouldPersistTaps="handled">
        <Card style={{ gap: 14, backgroundColor: c.canvas, borderWidth: 1, borderColor: c.line }}>
          <Txt variant="title">Хувийн мэдээлэл</Txt>
          <FormField control={profile.control} name="name" label="Нэр" autoComplete="name" />
          <Txt variant="small" tone="muted">
            Утас: {user.phone ? `${formatPhone(user.phone)}${user.phoneVerified ? " ✓" : " (баталгаажаагүй)"}` : "нэмээгүй"}
            {"\n"}Имэйл: {user.email ? `${user.email}${user.emailVerified ? " ✓" : " (баталгаажаагүй)"}` : "нэмээгүй"}
            {"\n"}Утас, имэйлээ нэмэх, солих, баталгаажуулахыг вэб сайтын «Профайл» хэсгээс хийнэ.
          </Txt>
          <Button title="Хадгалах" loading={update.isPending} disabled={!profile.formState.isDirty} onPress={() => void saveProfile()} />
        </Card>

        <Card style={{ gap: 14, backgroundColor: c.canvas, borderWidth: 1, borderColor: c.line }}>
          <Txt variant="title">Нууц үг солих</Txt>
          <FormField control={pw.control} name="currentPassword" label="Одоогийн нууц үг" secureTextEntry autoComplete="current-password" />
          <FormField
            control={pw.control}
            name="newPassword"
            label="Шинэ нууц үг"
            hint="Дор хаяж 8 тэмдэгт, үсэг болон тоо агуулна"
            secureTextEntry
            autoComplete="new-password"
          />
          <Button title="Нууц үг солих" variant="ink" loading={changePw.isPending} onPress={() => void savePassword()} />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
