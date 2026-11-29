import { zodResolver } from "@hookform/resolvers/zod";
import { createReviewSchema, type CreateReviewInput } from "@volt/shared";
import { router, useLocalSearchParams } from "expo-router";
import { Star } from "lucide-react-native";
import { Controller, useForm } from "react-hook-form";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FormField } from "@/components/FormField";
import { toast } from "@/components/Toast";
import { Button, Field, Txt } from "@/components/ui";
import { useCreateReview } from "@/features/catalog";
import { getErrorMessage } from "@/lib/api";
import { applyServerErrors } from "@/lib/form";
import { useTheme } from "@/lib/theme";

const LABELS = ["", "Муу", "Дунд зэрэг", "Сайн", "Маш сайн", "Гайхалтай"];

export default function ReviewScreen() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { slug, name } = useLocalSearchParams<{ slug: string; name?: string }>();
  const create = useCreateReview(slug);
  const { control, handleSubmit, setError } = useForm<CreateReviewInput>({
    resolver: zodResolver(createReviewSchema),
    defaultValues: { rating: 0, title: "", comment: "" },
  });

  const onSubmit = handleSubmit((values) =>
    create.mutate(values, {
      onSuccess: (msg) => {
        toast.success(msg);
        router.back();
      },
      onError: (err) => {
        if (!applyServerErrors(err, setError)) toast.error(getErrorMessage(err));
      },
    }),
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.canvas }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 18, paddingBottom: insets.bottom + 32 }} keyboardShouldPersistTaps="handled">
        {name ? <Txt tone="muted">{name}</Txt> : null}
        <Controller
          control={control}
          name="rating"
          render={({ field, fieldState }) => {
            const v = Number(field.value) || 0;
            return (
              <Field label="Үнэлгээ" error={fieldState.error?.message}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }} accessibilityRole="adjustable" accessibilityValue={{ min: 0, max: 5, now: v }}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Pressable key={n} onPress={() => field.onChange(n)} hitSlop={4} accessibilityLabel={`${n} од`}>
                      <Star size={36} color="#f5a524" fill={v >= n ? "#f5a524" : "transparent"} strokeWidth={1.5} />
                    </Pressable>
                  ))}
                  <Txt tone="muted" style={{ marginLeft: 8 }}>
                    {LABELS[v]}
                  </Txt>
                </View>
              </Field>
            );
          }}
        />
        <FormField control={control} name="title" label="Гарчиг" optional placeholder="Товчхондоо" maxLength={80} />
        <FormField control={control} name="comment" label="Сэтгэгдэл" hint="Дор хаяж 10 тэмдэгт" multiline placeholder="Бараа танд хэр таалагдсан бэ?" maxLength={2000} />
        <Txt variant="caption" tone="muted">
          Сэтгэгдлийг админ шалгасны дараа нийтлэгдэнэ.
        </Txt>
        <Button title="Илгээх" size="lg" loading={create.isPending} onPress={() => void onSubmit()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
