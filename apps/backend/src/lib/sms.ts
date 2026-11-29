import { env } from "../config/env.js";
import { logger } from "./logger.js";

/**
 * SMS илгээх.
 *  - console: илгээхгүй, агуулгыг backend-ийн console-д хэвлэнэ (хөгжүүлэлт)
 *  - messagepro: CallPro MessagePro — GET {endpoint}/send?key&from&to&text,
 *    хариу: [{ "Result": "SUCCESS", "Message ID": 123 }]
 */
export const smsEnabled = () => env.SMS_PROVIDER !== "console";

export class SmsError extends Error {}

export async function sendSms(to: string, text: string): Promise<void> {
  if (env.SMS_PROVIDER === "console") {
    logger.warn({ to }, `📱 SMS_PROVIDER=console тул SMS илгээсэнгүй. Агуулга: ${text}`);
    return;
  }

  const params = new URLSearchParams({ key: env.MESSAGEPRO_API_KEY!, from: env.MESSAGEPRO_FROM!, to, text });
  const url = `${env.MESSAGEPRO_ENDPOINT.replace(/\/$/, "")}/send?${params.toString()}`;
  let res: Response;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  } catch (err) {
    logger.error({ err, to }, "MessagePro-д холбогдож чадсангүй");
    throw new SmsError("SMS үйлчилгээнд холбогдож чадсангүй");
  }
  const body = await res.text();
  let result: { Result?: string; Reason?: string } | undefined;
  try {
    const parsed = JSON.parse(body) as unknown;
    result = (Array.isArray(parsed) ? parsed[0] : parsed) as typeof result;
  } catch {
    // JSON биш хариу
  }
  if (!res.ok || result?.Result?.toUpperCase() !== "SUCCESS") {
    logger.error({ status: res.status, body: body.slice(0, 300), to }, "MessagePro SMS илгээж чадсангүй");
    throw new SmsError("SMS илгээж чадсангүй");
  }
}
