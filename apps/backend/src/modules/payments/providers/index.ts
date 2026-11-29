import { PAYMENT_METHOD_INFO, PAYMENT_METHODS, type PaymentMethod, type PaymentMethodOption } from "@volt/shared";
import { env } from "../../../config/env.js";
import { logger } from "../../../lib/logger.js";
import { bankTransferProvider } from "./bank.provider.js";
import { cardProvider, socialPayProvider } from "./golomt.provider.js";
import { monpayProvider } from "./monpay.provider.js";
import { qpayProvider } from "./qpay.provider.js";
import { storepayProvider } from "./storepay.provider.js";
import type { PaymentProvider } from "./types.js";

export * from "./types.js";

const ALL: Record<PaymentMethod, PaymentProvider> = {
  QPAY: qpayProvider,
  SOCIALPAY: socialPayProvider,
  CARD: cardProvider,
  MONPAY: monpayProvider,
  STOREPAY: storepayProvider,
  BANK_TRANSFER: bankTransferProvider,
};

export function getProvider(method: string): PaymentProvider {
  return ALL[(PAYMENT_METHODS as readonly string[]).includes(method) ? (method as PaymentMethod) : "QPAY"];
}

/**
 * Checkout-д харуулах хэрэгслүүд — PAYMENT_METHODS-ийн дарааллаар.
 * Production-д туршилтын (mock) горимтой хэрэгслийг нууна: жинхэнэ мөнгө авахгүй хэрэгслийг худалдан авагчид үзүүлэхгүй.
 */
export const enabledMethods: PaymentMethod[] = (() => {
  const wanted = env.PAYMENT_METHODS.split(",")
    .map((m) => m.trim().toUpperCase())
    .filter((m): m is PaymentMethod => (PAYMENT_METHODS as readonly string[]).includes(m));
  const unique = [...new Set(wanted)];
  const result = unique.filter((m) => {
    if (env.isProd && !env.DEMO_MODE && ALL[m].mode === "mock") {
      logger.warn({ method: m }, "Production-д mock горимтой төлбөрийн хэрэгслийг нуулаа — тохиргоогоо шалгана уу");
      return false;
    }
    return true;
  });
  return result.length ? result : ["QPAY"];
})();

export function isEnabled(method: PaymentMethod) {
  return enabledMethods.includes(method);
}

export function methodOptions(): PaymentMethodOption[] {
  return enabledMethods.map((m) => ({ method: m, ...PAYMENT_METHOD_INFO[m], mock: ALL[m].mode === "mock" }));
}

export function providerModes() {
  return Object.fromEntries(enabledMethods.map((m) => [m, ALL[m].mode]));
}
