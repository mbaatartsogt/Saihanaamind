import { getErrorCode, getErrorMessage, getFieldErrors } from "./api";

/** OTP илгээх үеийн "хүлээнэ үү" алдаанаас үлдсэн секунд */
export function cooldownSeconds(err: unknown): number | null {
  if (getErrorCode(err) !== "OTP_COOLDOWN") return null;
  const n = Number(getFieldErrors(err)?.retryAfter?.[0]);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Код шалгах үеийн алдаа (буруу, хугацаа дууссан) эсэх */
export function isCodeError(err: unknown) {
  const code = getErrorCode(err);
  return code === "OTP_INVALID" || code === "OTP_EXPIRED";
}

export { getErrorMessage };
