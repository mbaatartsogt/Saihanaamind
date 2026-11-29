/**
 * Дансаар шилжүүлэх. Банкны API шаардахгүй: хэрэглэгч гүйлгээний утгад захиалгын дугаараа бичиж
 * шилжүүлнэ, админ хуулгаас шалгаад "Төлбөр орсон" гэж гараар баталгаажуулна.
 * BANK_TRANSFER_ACCOUNT тохируулаагүй бол туршилтын (mock) горимд жишээ данс харуулна.
 */
import type { BankTransferInfo } from "@volt/shared";
import { env } from "../../../config/env.js";
import { MockLedger, type PaymentProvider } from "./types.js";

const configured = !!(env.BANK_TRANSFER_ACCOUNT && env.BANK_TRANSFER_NAME);
const mockLedger = new MockLedger();

export const bankTransferProvider: PaymentProvider = {
  method: "BANK_TRANSFER",
  mode: configured ? "live" : "mock",
  ttlMinutes: env.BANK_TRANSFER_TTL_HOURS * 60,

  async create(p) {
    const info: BankTransferInfo = {
      bankName: env.BANK_TRANSFER_BANK,
      accountNumber: env.BANK_TRANSFER_ACCOUNT ?? "5000 0000 00",
      accountName: env.BANK_TRANSFER_NAME ?? "Жишээ ХХК (туршилт)",
      reference: p.orderNumber,
    };
    return { invoiceId: p.attemptRef, providerData: { ...info } };
  },

  /** Автоматаар шалгах боломжгүй — админ баталгаажуулна (mock-д туршилтын товчоор) */
  async check(inv) {
    return mockLedger.check(inv.invoiceId);
  },

  async cancel(inv) {
    mockLedger.cancel(inv.invoiceId);
  },

  simulate: configured ? undefined : (inv, amount) => mockLedger.pay(inv.invoiceId, amount ?? inv.amount),
};
