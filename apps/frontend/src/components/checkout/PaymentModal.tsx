import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useQueryClient } from "@tanstack/react-query";
import { formatMNT, PAYMENT_METHOD_INFO, type OrderDto, type PaymentDto, type PaymentMethod } from "@volt/shared";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Check, Clock, Copy, Download, ExternalLink, Loader2, RefreshCw, Smartphone, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMe } from "@/features/auth/hooks";
import {
  orderKey,
  useChangePaymentMethod,
  useMockPay,
  usePaymentMethods,
  usePaymentStatus,
  useRegenerateInvoice,
} from "@/features/orders/hooks";
import { getErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { MethodMark, PaymentMethodPicker } from "./PaymentMethodPicker";

function useCountdown(expiresAt: string | null | undefined) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!expiresAt) return { left: 0, label: "--:--" };
  const left = Math.max(0, Math.floor((new Date(expiresAt).getTime() - now) / 1000));
  const h = Math.floor(left / 3600);
  const label =
    h >= 1
      ? `${h} цаг ${String(Math.floor((left % 3600) / 60)).padStart(2, "0")} мин`
      : `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
  return { left, label };
}

function BankButton({ name, description, logo, link }: { name: string; description: string; logo: string | null; link: string }) {
  const initials = name.replace(/bank|банк/gi, "").trim().slice(0, 2).toUpperCase();
  return (
    <a
      href={link}
      className="flex flex-col items-center gap-1.5 rounded-lg p-2 text-center transition-colors hover:bg-surface active:bg-surface-2"
      aria-label={`${description || name} апп-аар төлөх`}
    >
      <span className="flex size-12 items-center justify-center overflow-hidden rounded-[14px] bg-surface text-sm font-semibold text-ink shadow-sm">
        {logo ? <img src={logo} alt="" className="size-full object-cover" loading="lazy" /> : initials}
      </span>
      <span className="line-clamp-2 text-[11px] leading-tight text-muted">{description || name}</span>
    </a>
  );
}

function CopyRow({ label, value, display }: { label: string; value: string; display?: string }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} хуулагдлаа`);
    } catch {
      toast.error("Хуулж чадсангүй — гараар хуулна уу");
    }
  };
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <div className="min-w-0">
        <p className="text-xs text-muted">{label}</p>
        <p className="truncate font-medium tabular-nums">{display ?? value}</p>
      </div>
      <Button type="button" variant="outline" size="sm" className="h-8 shrink-0" onClick={copy} aria-label={`${label} хуулах`}>
        <Copy /> Хуулах
      </Button>
    </div>
  );
}

function QrBlock({ payment, alt }: { payment: PaymentDto; alt: string }) {
  if (!payment.qrImage && !payment.qrText) return null;
  return (
    <section className="flex flex-col items-center" aria-label="QR код">
      {payment.qrImage ? (
        <img src={`data:image/png;base64,${payment.qrImage}`} alt={alt} className="size-52 rounded-lg border border-line bg-white p-2 sm:size-64" />
      ) : (
        <p className="break-all rounded-lg bg-surface p-4 font-mono text-xs">{payment.qrText}</p>
      )}
    </section>
  );
}

/** Сонгосон хэрэгслээс хамаарсан төлөх заавар */
function PaymentBody({ order, payment }: { order: OrderDto; payment: PaymentDto }) {
  const m = payment.method;

  if (m === "QPAY") {
    return (
      <div className="flex flex-col">
        {payment.deeplinks.length > 0 && (
          <section className="order-1 sm:order-2 sm:mt-6" aria-labelledby="banks-title">
            <h3 id="banks-title" className="mb-2 flex items-center gap-1.5 text-sm font-medium">
              <Smartphone className="size-4 text-muted" />
              <span className="sm:hidden">Банкны аппаа сонгоно уу</span>
              <span className="hidden sm:inline">Энэ төхөөрөмжөөс банкны аппаар төлөх</span>
            </h3>
            <div className="grid grid-cols-4 gap-1">
              {payment.deeplinks.map((b) => (
                <BankButton key={b.name + b.link} {...b} />
              ))}
            </div>
          </section>
        )}
        <div className="order-2 mt-6 sm:order-1 sm:mt-0">
          <QrBlock payment={payment} alt="QPay QR код — банкны аппаараа уншуулна уу" />
          <p className="mt-3 text-center text-sm text-muted">Банкны аппаа нээгээд QR кодыг уншуулна уу</p>
          {payment.shortUrl && (
            <p className="mt-1 text-center">
              <a href={payment.shortUrl} target="_blank" rel="noreferrer" className="text-sm font-medium text-volt hover:underline">
                QPay холбоосоор төлөх
              </a>
            </p>
          )}
        </div>
      </div>
    );
  }

  if (m === "MONPAY") {
    return (
      <div>
        <QrBlock payment={payment} alt="MonPay QR код — MonPay аппаараа уншуулна уу" />
        <ol className="mx-auto mt-4 max-w-xs list-decimal space-y-1 pl-5 text-sm text-muted">
          <li>MonPay аппаа нээгээд "QR уншуулах"-ыг дарна</li>
          <li>Энэ QR кодыг уншуулж, төлбөрөө баталгаажуулна</li>
        </ol>
        {payment.qrImage && (
          <p className="mt-3 text-center">
            <a
              href={`data:image/png;base64,${payment.qrImage}`}
              download={`monpay-${order.orderNumber}.png`}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-volt hover:underline"
            >
              <Download className="size-4" /> Утсан дээр бол QR-ыг зураг болгож хадгалах
            </a>
          </p>
        )}
      </div>
    );
  }

  if (m === "CARD" || m === "SOCIALPAY") {
    const social = m === "SOCIALPAY";
    return (
      <div className="space-y-4">
        {social && payment.deeplinks.length > 0 && (
          <Button asChild size="lg" className="w-full sm:hidden">
            <a href={payment.deeplinks[0]!.link}>
              <Smartphone /> SocialPay апп нээх
            </a>
          </Button>
        )}
        {payment.redirectUrl ? (
          <Button
            size="lg"
            variant={social ? "outline" : "ink"}
            className={cn("w-full", social && payment.deeplinks.length > 0 && "max-sm:hidden")}
            onClick={() => window.location.assign(payment.redirectUrl!)}
          >
            <ExternalLink /> {social ? "SocialPay-ээр төлөх" : "Картаар төлөх"}
          </Button>
        ) : (
          social && <QrBlock payment={payment} alt="SocialPay QR код" />
        )}
        <p className="text-center text-sm text-muted">
          {social
            ? "Голомт банкны аюулгүй хуудсанд SocialPay-ээр баталгаажуулна. Төлсний дараа энэ хуудас руу автоматаар буцна."
            : "Голомт банкны аюулгүй хуудсанд картын мэдээллээ оруулна. Бид таны картын мэдээллийг хадгалахгүй."}
        </p>
      </div>
    );
  }

  if (m === "STOREPAY") {
    return (
      <div className="rounded-lg bg-surface p-5">
        <p className="font-medium">StorePay аппдаа баталгаажуулна уу</p>
        <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-muted">
          <li>
            <span className="text-ink">{payment.appPhone ?? order.shipping.phone}</span> дугаартай StorePay аппаа нээнэ
          </li>
          <li>Ирсэн худалдан авалтын хүсэлтийг шалгаж баталгаажуулна</li>
          <li>Баталгаажмагц энэ цонх автоматаар шинэчлэгдэнэ</li>
        </ol>
        <p className="mt-3 text-xs text-muted">{formatMNT(payment.amount)}-ийг 4 хувааж, 2 долоо хоног тутам төлнө. Нөхцөлийг StorePay апп дээрээс харна уу.</p>
      </div>
    );
  }

  // BANK_TRANSFER
  const bank = payment.bank;
  return (
    <div>
      {bank && (
        <div className="divide-y divide-line rounded-lg border border-line px-4">
          <div className="py-2.5">
            <p className="text-xs text-muted">Банк</p>
            <p className="font-medium">{bank.bankName}</p>
          </div>
          <CopyRow label="Дансны дугаар" value={bank.accountNumber.replace(/\s/g, "")} display={bank.accountNumber} />
          <div className="py-2.5">
            <p className="text-xs text-muted">Хүлээн авагч</p>
            <p className="font-medium">{bank.accountName}</p>
          </div>
          <CopyRow label="Дүн" value={String(payment.amount)} display={formatMNT(payment.amount)} />
          <CopyRow label="Гүйлгээний утга" value={bank.reference} />
        </div>
      )}
      <p className="mt-3 rounded-md bg-warning/10 px-3 py-2 text-[13px] text-ink">
        Гүйлгээний утгад заавал <b className="tabular-nums">{bank?.reference ?? order.orderNumber}</b> гэж бичнэ үү. Бид хуулгаас шалгаж баталгаажуулмагц захиалга идэвхжинэ.
      </p>
    </div>
  );
}

interface Props {
  order: OrderDto;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Төлбөрийн цонх — QPay, SocialPay, карт, MonPay, StorePay, дансаар.
 * Төлөвийг 3 секунд тутам серверээс шалгана. Хүсвэл өөр хэрэгсэл рүү сольж болно.
 */
export function PaymentModal({ order, open, onOpenChange }: Props) {
  const reduce = useReducedMotion();
  const payment = order.payment;
  const status = usePaymentStatus(order.orderNumber, open && order.status === "PENDING");
  const regenerate = useRegenerateInvoice(order.orderNumber);
  const change = useChangePaymentMethod(order.orderNumber);
  const mockPay = useMockPay(order.orderNumber);
  const { data: methods } = usePaymentMethods();
  const { data: me } = useMe();
  const { left, label } = useCountdown(payment?.expiresAt);
  const [choosing, setChoosing] = useState(false);
  const [nextMethod, setNextMethod] = useState<PaymentMethod>(order.paymentMethod);
  const [phone, setPhone] = useState("");

  const method = payment?.method ?? order.paymentMethod;
  const info = PAYMENT_METHOD_INFO[method];
  const paid = order.status === "PAID" || status.data?.orderStatus === "PAID" || status.data?.paymentStatus === "PAID";
  const cancelled = !paid && (order.status === "CANCELLED" || status.data?.orderStatus === "CANCELLED");
  const expired = !paid && !cancelled && (!payment || payment.status !== "PENDING" || left === 0);

  // Төлөв өөрчлөгдмөгц захиалгын дэлгэрэнгүйг шинэчилнэ
  const qc = useQueryClient();
  const serverStatus = status.data?.orderStatus;
  useEffect(() => {
    if (serverStatus && serverStatus !== order.status) {
      qc.invalidateQueries({ queryKey: orderKey(order.orderNumber) });
      qc.invalidateQueries({ queryKey: ["orders", "list"] });
    }
  }, [serverStatus, order.status, order.orderNumber, qc]);

  useEffect(() => {
    if (!open) setChoosing(false);
  }, [open]);

  const openChooser = () => {
    setNextMethod(method);
    setPhone(payment?.appPhone ?? order.shipping.phone ?? me?.phone ?? "");
    setChoosing(true);
  };

  const applyChange = () =>
    change.mutate(
      { method: nextMethod, paymentPhone: nextMethod === "STOREPAY" ? phone.replace(/\D/g, "") : undefined },
      {
        onSuccess: () => {
          setChoosing(false);
          toast.success(`${PAYMENT_METHOD_INFO[nextMethod].label} сонгогдлоо`);
        },
        onError: (err) => toast.error(getErrorMessage(err)),
      },
    );

  const doRegenerate = () => regenerate.mutate(undefined, { onError: (err) => toast.error(getErrorMessage(err)) });
  const waitingText =
    method === "BANK_TRANSFER" ? "Шилжүүлэг хүлээж байна" : method === "STOREPAY" ? "Баталгаажуулалт хүлээж байна" : "Төлбөр хүлээж байна";

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] data-[state=open]:animate-[fade-in_150ms_ease-out]" />
        <DialogPrimitive.Content
          className={cn(
            "fixed z-50 flex max-h-[94dvh] w-full flex-col overflow-y-auto bg-canvas shadow-2xl focus:outline-none",
            "inset-x-0 bottom-0 rounded-t-xl sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-w-[460px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl",
            "data-[state=open]:animate-[sheet-in_220ms_cubic-bezier(0.2,0.9,0.3,1)]",
          )}
        >
          <div className="flex items-center justify-between gap-3 px-6 pt-5">
            <DialogPrimitive.Title className="flex items-center gap-2.5 text-[17px] font-semibold">
              {choosing ? (
                <button type="button" onClick={() => setChoosing(false)} className="-ml-1 rounded-full p-1 hover:bg-surface" aria-label="Буцах">
                  <ArrowLeft className="size-5" />
                </button>
              ) : (
                <MethodMark method={method} className="size-8 rounded-[8px] [&_svg]:size-4" />
              )}
              {choosing ? "Төлбөрийн хэрэгсэл солих" : info.action}
            </DialogPrimitive.Title>
            <DialogPrimitive.Close className="-mr-2 rounded-full p-2 text-muted hover:bg-surface hover:text-ink" aria-label="Хаах">
              <X className="size-5" />
            </DialogPrimitive.Close>
          </div>
          <DialogPrimitive.Description className="sr-only">
            Захиалга {order.orderNumber}, нийт {formatMNT(order.total)}. {info.description}.
          </DialogPrimitive.Description>

          <div className="px-6 pb-6 pt-4 pb-safe">
            <div className="text-center">
              <p className="text-sm text-muted">Захиалга {order.orderNumber}</p>
              <p className="mt-1 text-[32px] font-semibold tracking-[-0.03em] tabular-nums">{formatMNT(order.total)}</p>
            </div>

            {paid ? (
              <div className="flex flex-col items-center py-8 text-center" role="status">
                <motion.span
                  initial={reduce ? false : { scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 260, damping: 18 }}
                  className="flex size-20 items-center justify-center rounded-full bg-success text-white"
                >
                  <Check className="size-10" strokeWidth={2.5} />
                </motion.span>
                <p className="mt-5 text-xl font-semibold">Төлбөр амжилттай</p>
                <p className="mt-1 max-w-xs text-[15px] text-muted">Таны захиалгыг хүлээн авлаа. Бэлтгэж эхэлмэгц мэдэгдэнэ.</p>
                <Button className="mt-7 w-full" onClick={() => onOpenChange(false)}>
                  Захиалгаа харах
                </Button>
              </div>
            ) : cancelled ? (
              <div className="py-8 text-center" role="status">
                <p className="text-lg font-semibold">Захиалга цуцлагдсан</p>
                <p className="mt-1 text-muted">Төлбөрийн хугацаа дууссан эсвэл цуцлагдсан тул нөөцөд буцаагдлаа. Сагснаас дахин захиална уу.</p>
              </div>
            ) : choosing ? (
              <div className="mt-5">
                <PaymentMethodPicker methods={methods ?? []} value={nextMethod} onChange={setNextMethod} columns={1} disabled={change.isPending} />
                {nextMethod === "STOREPAY" && (
                  <label className="mt-4 block">
                    <span className="text-sm font-medium">StorePay-д бүртгэлтэй утас</span>
                    <Input className="mt-1.5" inputMode="numeric" maxLength={8} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} />
                  </label>
                )}
                <Button
                  className="mt-5 w-full"
                  size="lg"
                  loading={change.isPending}
                  disabled={nextMethod === "STOREPAY" && phone.length !== 8}
                  onClick={applyChange}
                >
                  {PAYMENT_METHOD_INFO[nextMethod].action}
                </Button>
              </div>
            ) : expired || !payment ? (
              <div className="flex flex-col items-center py-8 text-center">
                <Clock className="size-10 text-muted" strokeWidth={1.5} aria-hidden />
                <p className="mt-4 text-lg font-semibold">{payment ? "Нэхэмжлэхийн хугацаа дууссан" : "Нэхэмжлэх үүсээгүй байна"}</p>
                <p className="mt-1 text-[15px] text-muted">Дахин үүсгэх эсвэл өөр хэрэгслээр төлнө үү.</p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  <Button loading={regenerate.isPending} onClick={doRegenerate}>
                    <RefreshCw /> Дахин үүсгэх
                  </Button>
                  <Button variant="outline" onClick={openChooser}>
                    Өөр хэрэгсэл
                  </Button>
                </div>
              </div>
            ) : (
              <div className="mt-5">
                <PaymentBody order={order} payment={payment} />

                <div className="mt-6 flex items-center justify-between rounded-lg bg-surface px-4 py-3 text-sm" role="status" aria-live="polite">
                  <span className="flex items-center gap-2">
                    <Loader2 className="size-4 animate-spin text-volt" aria-hidden />
                    {waitingText}
                  </span>
                  <span className={cn("tabular-nums", left < 120 ? "font-semibold text-sale" : "text-muted")} aria-label={`${label} үлдсэн`}>
                    {label}
                  </span>
                </div>

                <button type="button" onClick={openChooser} className="mt-3 w-full text-center text-sm font-medium text-volt hover:underline">
                  Өөр хэрэгслээр төлөх
                </button>

                {payment.mock && (
                  <div className="mt-4 rounded-lg border border-dashed border-warning/60 p-4">
                    <p className="text-sm font-medium text-warning">Туршилтын горим</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      {method === "BANK_TRANSFER"
                        ? "Дэлгүүрийн дансны мэдээлэл тохируулаагүй тул жишээ данс харуулж байна. Админ баталгаажуулсан мэт болгож шалгана."
                        : `${info.label}-тэй байгуулсан гэрээний эрх тохируулаагүй тул жинхэнэ мөнгө шилжихгүй. Төлсөн мэт болгож урсгалыг шалгана.`}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="ink"
                        loading={mockPay.isPending}
                        onClick={() => mockPay.mutate(undefined, { onError: (e) => toast.error(getErrorMessage(e)) })}
                      >
                        Төлсөн болгох
                      </Button>
                      {method !== "STOREPAY" && method !== "BANK_TRANSFER" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={mockPay.isPending}
                          onClick={() =>
                            mockPay.mutate(1000, {
                              onSuccess: () => toast.warning("Дутуу төлөлт — захиалга баталгаажаагүй (AMOUNT_MISMATCH)"),
                              onError: (e) => toast.error(getErrorMessage(e)),
                            })
                          }
                        >
                          Дутуу төлөх (₮1,000)
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
