import { zodResolver } from "@hookform/resolvers/zod";
import { addressSchema, CITIES, UB_CITY, UB_DISTRICTS, type Address, type AddressInput } from "@volt/shared";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Pressable, Switch, View } from "react-native";
import { useSaveAddress } from "@/features/account";
import { useMe } from "@/features/auth";
import { getErrorMessage } from "@/lib/api";
import { applyServerErrors } from "@/lib/form";
import { useTheme } from "@/lib/theme";
import { FormField } from "./FormField";
import { toast } from "./Toast";
import { Button, Field, SelectField, Txt } from "./ui";

export function AddressForm({ address, onDone }: { address?: Address; onDone: (saved: Address) => void }) {
  const { c } = useTheme();
  const { data: user } = useMe();
  const save = useSaveAddress();
  const { control, handleSubmit, setValue, setError } = useForm<AddressInput>({
    resolver: zodResolver(addressSchema),
    defaultValues: address
      ? {
          label: address.label ?? "",
          fullName: address.fullName,
          phone: address.phone,
          city: address.city as AddressInput["city"],
          district: address.district,
          khoroo: address.khoroo ?? "",
          detail: address.detail,
          isDefault: address.isDefault,
        }
      : { label: "", fullName: user?.name ?? "", phone: user?.phone ?? "", city: UB_CITY, district: "", khoroo: "", detail: "", isDefault: false },
  });
  const city = useWatch({ control, name: "city" });
  const isUB = city === UB_CITY;

  const onSubmit = handleSubmit((input) =>
    save.mutate(
      { id: address?.id, input },
      {
        onSuccess: (saved) => {
          toast.success(address ? "Хаяг шинэчлэгдлээ" : "Хаяг нэмэгдлээ");
          onDone(saved);
        },
        onError: (err) => {
          if (!applyServerErrors(err, setError)) toast.error(getErrorMessage(err));
        },
      },
    ),
  );

  return (
    <View style={{ gap: 16 }}>
      <FormField control={control} name="fullName" label="Хүлээн авагч" autoComplete="name" />
      <FormField control={control} name="phone" label="Утас" keyboardType="phone-pad" autoComplete="tel" />
      <Controller
        control={control}
        name="city"
        render={({ field, fieldState }) => (
          <Field label="Хот / аймаг" error={fieldState.error?.message}>
            <SelectField
              title="Хот / аймаг"
              value={field.value ?? ""}
              options={CITIES}
              onChange={(v) => {
                field.onChange(v);
                setValue("district", "");
              }}
              invalid={!!fieldState.error}
            />
          </Field>
        )}
      />
      {isUB ? (
        <Controller
          control={control}
          name="district"
          render={({ field, fieldState }) => (
            <Field label="Дүүрэг" error={fieldState.error?.message}>
              <SelectField title="Дүүрэг" value={field.value ?? ""} options={UB_DISTRICTS} onChange={field.onChange} placeholder="Сонгох" invalid={!!fieldState.error} />
            </Field>
          )}
        />
      ) : (
        <FormField control={control} name="district" label="Сум" placeholder="Жишээ: Эрдэнэт сум" />
      )}
      <FormField control={control} name="khoroo" label={isUB ? "Хороо" : "Баг"} optional placeholder={isUB ? "Жишээ: 15-р хороо" : "Жишээ: 3-р баг"} />
      <FormField
        control={control}
        name="detail"
        label="Дэлгэрэнгүй хаяг"
        hint="Байр, орц, давхар, тоот, орцны код"
        multiline
        placeholder="Жишээ: Зайсан, 21-р байр, 2-р орц, 5 давхар, 52 тоот"
      />
      <FormField control={control} name="label" label="Хаягийн нэр" optional placeholder="Гэр, Ажил" />
      {!address?.isDefault ? (
        <Controller
          control={control}
          name="isDefault"
          render={({ field }) => (
            <Pressable onPress={() => field.onChange(!field.value)} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }} accessibilityRole="switch" accessibilityState={{ checked: !!field.value }}>
              <Txt>Үндсэн хаяг болгох</Txt>
              <Switch value={!!field.value} onValueChange={field.onChange} trackColor={{ true: c.volt, false: c.surface2 }} />
            </Pressable>
          )}
        />
      ) : null}
      <Button title={address ? "Өөрчлөлт хадгалах" : "Хаяг нэмэх"} size="lg" loading={save.isPending} onPress={() => void onSubmit()} style={{ marginTop: 6 }} />
    </View>
  );
}
