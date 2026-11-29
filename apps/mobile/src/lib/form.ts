import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { getFieldErrors } from "./api";

/** Серверийн 422 details-ийг form-ын талбарууд дээр харуулна. Харуулсан бол true. */
export function applyServerErrors<T extends FieldValues>(err: unknown, setError: UseFormSetError<T>): boolean {
  const details = getFieldErrors(err);
  if (!details) return false;
  let applied = false;
  for (const [key, messages] of Object.entries(details)) {
    if (key === "_" || !messages[0]) continue;
    setError(key as Path<T>, { type: "server", message: messages[0] });
    applied = true;
  }
  return applied;
}
