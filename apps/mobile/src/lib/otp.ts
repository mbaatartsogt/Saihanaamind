import { getErrorCode, getFieldErrors } from "./api";

export function cooldownSeconds(err: unknown): number | null {
  if (getErrorCode(err) !== "OTP_COOLDOWN") return null;
  const n = Number(getFieldErrors(err)?.retryAfter?.[0]);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export const isCodeError = (err: unknown) => ["OTP_INVALID", "OTP_EXPIRED"].includes(getErrorCode(err) ?? "");
