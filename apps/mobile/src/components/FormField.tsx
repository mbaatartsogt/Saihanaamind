import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";
import type { TextInputProps } from "react-native";
import { Field, Input } from "./ui";

/** react-hook-form + Input + алдааны мессеж */
export function FormField<T extends FieldValues>({
  control,
  name,
  label,
  hint,
  optional,
  ...input
}: {
  control: Control<T>;
  name: Path<T>;
  label: string;
  hint?: string;
  optional?: boolean;
} & Omit<TextInputProps, "value" | "onChangeText" | "onBlur">) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field label={label} error={fieldState.error?.message} hint={hint} optional={optional}>
          <Input
            {...input}
            value={field.value == null ? "" : String(field.value)}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            invalid={!!fieldState.error}
            accessibilityLabel={label}
          />
        </Field>
      )}
    />
  );
}
