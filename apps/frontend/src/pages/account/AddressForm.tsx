import { zodResolver } from "@hookform/resolvers/zod";
import { addressSchema, CITIES, UB_CITY, UB_DISTRICTS, type Address, type AddressInput } from "@volt/shared";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { useMe } from "@/features/auth/hooks";
import { useSaveAddress } from "@/features/addresses/hooks";
import { getErrorMessage } from "@/lib/api";
import { applyServerErrors } from "@/lib/form";

interface Props {
  address?: Address;
  onDone: () => void;
}

export function AddressForm({ address, onDone }: Props) {
  const { data: user } = useMe();
  const save = useSaveAddress();

  const form = useForm<AddressInput>({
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
      : {
          label: "",
          fullName: user?.name ?? "",
          phone: user?.phone ?? "",
          city: UB_CITY,
          district: "",
          khoroo: "",
          detail: "",
          isDefault: false,
        },
  });
  const { errors } = form.formState;
  const city = form.watch("city");
  const isUB = city === UB_CITY;

  const onSubmit = form.handleSubmit((input) =>
    save.mutate(
      { id: address?.id, input },
      {
        onSuccess: () => {
          toast.success(address ? "Хаяг шинэчлэгдлээ" : "Хаяг нэмэгдлээ");
          onDone();
        },
        onError: (err) => {
          if (!applyServerErrors(err, form.setError)) toast.error(getErrorMessage(err));
        },
      },
    ),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Хүлээн авагч" error={errors.fullName?.message}>
          <Input autoComplete="name" {...form.register("fullName")} />
        </Field>
        <Field label="Утас" error={errors.phone?.message}>
          <Input type="tel" inputMode="tel" autoComplete="tel-national" {...form.register("phone")} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Хот / аймаг" error={errors.city?.message}>
          <Select
            {...form.register("city", {
              onChange: () => form.setValue("district", ""),
            })}
          >
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={isUB ? "Дүүрэг" : "Сум"} error={errors.district?.message}>
          {isUB ? (
            <Select {...form.register("district")}>
              <option value="">Сонгох</option>
              {UB_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
          ) : (
            <Input placeholder="Жишээ: Эрдэнэт сум" {...form.register("district")} />
          )}
        </Field>
      </div>
      <Field label={isUB ? "Хороо" : "Баг"} optional error={errors.khoroo?.message}>
        <Input placeholder={isUB ? "Жишээ: 15-р хороо" : "Жишээ: 3-р баг"} {...form.register("khoroo")} />
      </Field>
      <Field label="Дэлгэрэнгүй хаяг" error={errors.detail?.message} hint="Байр, орц, давхар, тоот, орцны код">
        <Textarea rows={3} placeholder="Жишээ: Зайсан, 21-р байр, 2-р орц, 5 давхар, 52 тоот" {...form.register("detail")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
        <Field label="Хаягийн нэр" optional error={errors.label?.message}>
          <Input placeholder="Гэр, Ажил" {...form.register("label")} />
        </Field>
        {!address?.isDefault && (
          <label className="flex h-11 cursor-pointer items-center gap-3 text-[15px]">
            <input type="checkbox" className="size-[18px] accent-[var(--volt)]" {...form.register("isDefault")} />
            Үндсэн хаяг болгох
          </label>
        )}
      </div>
      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" onClick={onDone}>
          Болих
        </Button>
        <Button type="submit" loading={save.isPending}>
          {address ? "Өөрчлөлт хадгалах" : "Хаяг нэмэх"}
        </Button>
      </div>
    </form>
  );
}
