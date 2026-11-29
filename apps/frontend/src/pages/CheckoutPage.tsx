import { formatMNT, formatPhone, PAYMENT_METHOD_INFO, type PaymentMethod } from "@volt/shared";
import { Lock, MapPin, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { PaymentMethodPicker } from "@/components/checkout/PaymentMethodPicker";
import { Input, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAddresses } from "@/features/addresses/hooks";
import { useCart } from "@/features/cart/hooks";
import { useCreateOrder, usePaymentMethods } from "@/features/orders/hooks";
import { getErrorCode, getErrorMessage } from "@/lib/api";
import { usePageTitle } from "@/lib/usePageTitle";
import { assetUrl, cn } from "@/lib/utils";
import { useGuestCart } from "@/stores/cart";
import { AddressForm } from "./account/AddressForm";

export default function CheckoutPage() {
  usePageTitle("Захиалга баталгаажуулах");
  const navigate = useNavigate();
  const { data: addresses, isPending: addrPending } = useAddresses();
  const [addressId, setAddressId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [note, setNote] = useState("");
  const selected = addresses?.find((a) => a.id === addressId);
  const { cart, isLoading, refetch } = useCart({ city: selected?.city });
  const couponCode = useGuestCart((s) => s.couponCode);
  const setCoupon = useGuestCart((s) => s.setCoupon);
  const create = useCreateOrder();
  const { data: methods, isPending: methodsPending } = usePaymentMethods();
  const [method, setMethod] = useState<PaymentMethod>("QPAY");
  const [storepayPhone, setStorepayPhone] = useState("");

  // Тохиргоонд QPay унтраалттай бол эхний боломжит хэрэгслийг сонгоно
  useEffect(() => {
    if (methods?.length && !methods.some((m) => m.method === method)) setMethod(methods[0]!.method);
  }, [methods, method]);
  // StorePay-ийн утсыг хүргэлтийн утсаар бөглөнө
  useEffect(() => {
    if (selected?.phone && !storepayPhone) setStorepayPhone(selected.phone.replace(/\D/g, "").slice(-8));
  }, [selected?.phone, storepayPhone]);
  const storepayInvalid = method === "STOREPAY" && storepayPhone.length !== 8;

  // Үндсэн хаягийг анхнаасаа сонгоно; шинэ хаяг нэмбэл түүнийг сонгоно
  const prevCount = useRef<number | null>(null);
  useEffect(() => {
    if (!addresses) return;
    if (prevCount.current !== null && addresses.length > prevCount.current) {
      const newest = [...addresses].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
      if (newest) setAddressId(newest.id);
    } else if (!addressId && addresses.length) {
      setAddressId((addresses.find((a) => a.isDefault) ?? addresses[0])!.id);
    }
    prevCount.current = addresses.length;
  }, [addresses, addressId]);

  if (!isLoading && cart && cart.items.length === 0 && !create.isSuccess) return <Navigate to="/cart" replace />;

  const submit = () => {
    if (!addressId) {
      toast.error("Хүргэлтийн хаяг сонгоно уу");
      return;
    }
    if (storepayInvalid) {
      toast.error("StorePay-д бүртгэлтэй 8 оронтой утасны дугаараа оруулна уу");
      return;
    }
    create.mutate(
      {
        addressId,
        note: note || undefined,
        couponCode: cart?.coupon?.code,
        paymentMethod: method,
        paymentPhone: method === "STOREPAY" ? storepayPhone : undefined,
      },
      {
        onSuccess: (data) => {
          setCoupon(null);
          if (data.paymentError) toast.error(data.paymentError);
          navigate(`/account/orders/${data.order.orderNumber}?pay=1`, { replace: true });
        },
        onError: (err) => {
          const code = getErrorCode(err);
          toast.error(getErrorMessage(err));
          if (code === "CART_CHANGED" || code === "OUT_OF_STOCK") navigate("/cart");
          else refetch();
        },
      },
    );
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8 lg:px-8 lg:py-12">
      <h1 className="text-[30px] font-semibold tracking-[-0.03em] sm:text-[40px]">Захиалга баталгаажуулах</h1>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-14">
        <div className="min-w-0 space-y-10">
          {/* Хаяг */}
          <section aria-labelledby="addr-title">
            <div className="flex items-center justify-between">
              <h2 id="addr-title" className="text-lg font-semibold">
                Хүргэлтийн хаяг
              </h2>
              {addresses && addresses.length > 0 && (
                <Button variant="ghost" size="sm" onClick={() => setAddOpen(true)}>
                  <Plus /> Шинэ хаяг
                </Button>
              )}
            </div>
            <div className="mt-4">
              {addrPending ? (
                <Skeleton className="h-28 w-full rounded-lg" />
              ) : addresses?.length === 0 ? (
                <button
                  type="button"
                  onClick={() => setAddOpen(true)}
                  className="flex w-full flex-col items-center rounded-lg border border-dashed border-line px-6 py-10 text-center hover:border-muted"
                >
                  <MapPin className="size-7 text-muted" aria-hidden />
                  <span className="mt-3 font-medium">Хүргэлтийн хаяг нэмэх</span>
                  <span className="mt-1 text-sm text-muted">Хаягаа нэг удаа нэмэхэд дараагийн захиалгад хадгалагдана</span>
                </button>
              ) : (
                <div role="radiogroup" aria-label="Хүргэлтийн хаяг" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {addresses?.map((a) => {
                    const active = a.id === addressId;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setAddressId(a.id)}
                        className={cn(
                          "rounded-lg border p-4 text-left transition",
                          active ? "border-ink ring-1 ring-ink" : "border-line hover:border-muted/60",
                        )}
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="font-medium">{a.label || a.city}</span>
                          <span className={cn("flex size-5 items-center justify-center rounded-full border-2", active ? "border-ink" : "border-line")}>
                            {active && <span className="size-2.5 rounded-full bg-ink" />}
                          </span>
                        </span>
                        <span className="mt-1.5 block text-sm leading-relaxed text-muted">
                          {a.city}, {a.district}
                          {a.khoroo ? `, ${a.khoroo}` : ""}, {a.detail}
                        </span>
                        <span className="mt-1.5 block text-sm">
                          {a.fullName}, {formatPhone(a.phone)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          <section aria-labelledby="note-title">
            <h2 id="note-title" className="text-lg font-semibold">
              Нэмэлт тэмдэглэл <span className="text-sm font-normal text-muted">(заавал биш)</span>
            </h2>
            <Textarea
              className="mt-4"
              rows={3}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Жишээ: орцны код 1234, оройн 18 цагаас хойш хүргэнэ үү"
              aria-labelledby="note-title"
            />
          </section>

          <section aria-labelledby="pay-title">
            <h2 id="pay-title" className="text-lg font-semibold">
              Төлбөрийн хэрэгсэл
            </h2>
            <div className="mt-4">
              {methodsPending ? (
                <Skeleton className="h-40 w-full rounded-lg" />
              ) : (
                <PaymentMethodPicker methods={methods ?? []} value={method} onChange={setMethod} labelledBy="pay-title" />
              )}
              {method === "STOREPAY" && (
                <label className="mt-4 block max-w-xs">
                  <span className="text-sm font-medium">StorePay-д бүртгэлтэй утас</span>
                  <Input
                    className="mt-1.5"
                    inputMode="numeric"
                    autoComplete="tel"
                    maxLength={8}
                    value={storepayPhone}
                    onChange={(e) => setStorepayPhone(e.target.value.replace(/\D/g, ""))}
                    aria-invalid={storepayInvalid || undefined}
                  />
                  <span className="mt-1 block text-[13px] text-muted">Энэ дугаарын StorePay апп руу хүсэлт очно</span>
                </label>
              )}
              {method === "BANK_TRANSFER" && (
                <p className="mt-3 text-[13px] text-muted">
                  Захиалга хийсний дараа дансны мэдээлэл гарна. 24 цагийн дотор шилжүүлээгүй бол захиалга цуцлагдана.
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Дүн */}
        <aside className="lg:sticky lg:top-32 lg:self-start" aria-label="Захиалгын дүн">
          <div className="rounded-xl bg-surface p-6">
            <h2 className="font-semibold">Таны захиалга</h2>
            {isLoading || !cart ? (
              <Skeleton className="mt-4 h-40 w-full" />
            ) : (
              <>
                <ul className="mt-4 space-y-3">
                  {cart.items.map((i) => (
                    <li key={i.variantId} className="flex items-center gap-3">
                      <span className="relative flex size-14 shrink-0 items-center justify-center rounded-md bg-canvas">
                        {i.image && <img src={assetUrl(i.image.url)} alt="" className="size-11 object-contain" />}
                        <span className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-ink text-[11px] font-semibold text-canvas">
                          {i.billableQuantity}
                        </span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{i.name}</span>
                        <span className="block truncate text-xs text-muted">{i.variantName}</span>
                      </span>
                      <span className="text-sm tabular-nums">{formatMNT(i.lineTotal)}</span>
                    </li>
                  ))}
                </ul>
                <dl className="mt-5 space-y-2.5 border-t border-line pt-4 text-[15px]">
                  <div className="flex justify-between">
                    <dt className="text-muted">Барааны үнэ</dt>
                    <dd className="tabular-nums">{formatMNT(cart.subtotal)}</dd>
                  </div>
                  {cart.discount > 0 && (
                    <div className="flex justify-between text-success">
                      <dt>Хөнгөлөлт ({cart.coupon?.code})</dt>
                      <dd className="tabular-nums">−{formatMNT(cart.discount)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-muted">Хүргэлт{selected ? ` (${selected.city})` : ""}</dt>
                    <dd className="tabular-nums">{cart.shippingFee === 0 ? "Үнэгүй" : formatMNT(cart.shippingFee)}</dd>
                  </div>
                  <div className="flex justify-between border-t border-line pt-3 text-lg font-semibold">
                    <dt>Нийт</dt>
                    <dd className="tabular-nums">{formatMNT(cart.total)}</dd>
                  </div>
                </dl>
                {couponCode && !cart.coupon && <p className="mt-2 text-xs text-sale">{cart.couponError}</p>}
                {!cart.canCheckout && (
                  <p className="mt-3 text-sm text-sale">
                    Сагсанд асуудалтай бараа байна. <Link to="/cart" className="underline">Сагс руу буцах</Link>
                  </p>
                )}
                <Button
                  size="lg"
                  className="mt-6 w-full"
                  disabled={!cart.canCheckout || !addressId || storepayInvalid}
                  loading={create.isPending}
                  onClick={submit}
                >
                  {method === "BANK_TRANSFER" ? "Захиалга баталгаажуулах" : `${PAYMENT_METHOD_INFO[method].action} · ${formatMNT(cart.total)}`}
                </Button>
                <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted">
                  <Lock className="size-3.5" /> Үнийг сервер тооцоолж, төлбөрийг шууд төлбөрийн системээс баталгаажуулна
                </p>
              </>
            )}
          </div>
          <Link to="/cart" className="mt-4 block text-center text-sm font-medium text-volt hover:underline">
            Сагс руу буцах
          </Link>
        </aside>
      </div>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        {addOpen && (
          <DialogContent title="Шинэ хаяг">
            <AddressForm onDone={() => setAddOpen(false)} />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
