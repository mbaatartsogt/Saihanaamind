import { formatPhone, MAX_ADDRESSES_PER_USER, type Address } from "@volt/shared";
import { MapPin, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useAddresses, useDeleteAddress, useSetDefaultAddress } from "@/features/addresses/hooks";
import { getErrorMessage } from "@/lib/api";
import { usePageTitle } from "@/lib/usePageTitle";
import { AddressForm } from "./AddressForm";

type Editing = { mode: "create" } | { mode: "edit"; address: Address } | null;

function AddressCard({ address, onEdit }: { address: Address; onEdit: () => void }) {
  const setDefault = useSetDefaultAddress();
  const remove = useDeleteAddress();
  const [confirming, setConfirming] = useState(false);

  return (
    <li className="rounded-lg border border-line p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 font-semibold">
            {address.label || address.city}
            {address.isDefault && (
              <span className="rounded-full bg-volt-soft px-2.5 py-0.5 text-xs font-medium text-volt">Үндсэн</span>
            )}
          </p>
          <p className="mt-2 text-[15px] leading-relaxed">
            {address.city}, {address.district}
            {address.khoroo ? `, ${address.khoroo}` : ""}
            <br />
            {address.detail}
          </p>
          <p className="mt-2 text-sm text-muted">
            {address.fullName}, {formatPhone(address.phone)}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-line pt-3">
        <Button variant="ghost" size="sm" onClick={onEdit}>
          Засах
        </Button>
        {!address.isDefault && (
          <Button
            variant="ghost"
            size="sm"
            loading={setDefault.isPending}
            onClick={() =>
              setDefault.mutate(address.id, {
                onSuccess: () => toast.success("Үндсэн хаяг солигдлоо"),
                onError: (e) => toast.error(getErrorMessage(e)),
              })
            }
          >
            Үндсэн болгох
          </Button>
        )}
        <div className="flex-1" />
        {confirming ? (
          <div className="flex items-center gap-1" role="group" aria-label="Устгахыг баталгаажуулах">
            <span className="px-2 text-sm text-muted">Устгах уу?</span>
            <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>
              Үгүй
            </Button>
            <Button
              variant="danger"
              size="sm"
              loading={remove.isPending}
              onClick={() =>
                remove.mutate(address.id, {
                  onSuccess: () => toast.success("Хаяг устгагдлаа"),
                  onError: (e) => toast.error(getErrorMessage(e)),
                })
              }
            >
              Устгах
            </Button>
          </div>
        ) : (
          <Button variant="ghost" size="sm" className="text-sale" onClick={() => setConfirming(true)}>
            Устгах
          </Button>
        )}
      </div>
    </li>
  );
}

export default function AddressesPage() {
  usePageTitle("Хаягууд");
  const { data: addresses, isPending, isError, error, refetch } = useAddresses();
  const [editing, setEditing] = useState<Editing>(null);
  const canAdd = (addresses?.length ?? 0) < MAX_ADDRESSES_PER_USER;

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Хүргэлтийн хаягууд</h2>
          <p className="mt-1 text-sm text-muted">Захиалга хийхдээ эндээс сонгоно.</p>
        </div>
        {addresses && addresses.length > 0 && canAdd && (
          <Button size="sm" onClick={() => setEditing({ mode: "create" })}>
            <Plus /> Хаяг нэмэх
          </Button>
        )}
      </div>

      <div className="mt-6">
        {isPending ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-48 rounded-lg" />
            <Skeleton className="h-48 rounded-lg" />
          </div>
        ) : isError ? (
          <div className="rounded-lg bg-surface p-6 text-center">
            <p>{getErrorMessage(error, "Хаягуудыг ачаалж чадсангүй.")}</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
              Дахин ачаалах
            </Button>
          </div>
        ) : addresses.length === 0 ? (
          <div className="flex flex-col items-center rounded-lg bg-surface px-6 py-14 text-center">
            <MapPin className="size-8 text-muted" aria-hidden />
            <p className="mt-4 font-semibold">Хадгалсан хаяг алга</p>
            <p className="mt-1 max-w-xs text-sm text-muted">Хаягаа нэг удаа нэмчихвэл дараагийн захиалгад дахин бичих шаардлагагүй.</p>
            <Button className="mt-6" onClick={() => setEditing({ mode: "create" })}>
              <Plus /> Хаяг нэмэх
            </Button>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {addresses.map((a) => (
              <AddressCard key={a.id} address={a} onEdit={() => setEditing({ mode: "edit", address: a })} />
            ))}
          </ul>
        )}
      </div>

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        {editing && (
          <DialogContent title={editing.mode === "edit" ? "Хаяг засах" : "Шинэ хаяг"}>
            <AddressForm
              key={editing.mode === "edit" ? editing.address.id : "new"}
              address={editing.mode === "edit" ? editing.address : undefined}
              onDone={() => setEditing(null)}
            />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
