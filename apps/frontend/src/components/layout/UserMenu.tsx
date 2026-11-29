import { formatPhone } from "@volt/shared";
import { Heart, LogOut, MapPin, Package, User } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dropdown, DropdownContent, DropdownItem, DropdownLabel, DropdownSeparator, DropdownTrigger } from "@/components/ui/dropdown";
import { Skeleton } from "@/components/ui/skeleton";
import { useLogout, useMe } from "@/features/auth/hooks";

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function UserMenu() {
  const { data: user, isPending } = useMe();
  const logout = useLogout();
  const navigate = useNavigate();

  if (isPending) return <Skeleton className="size-9 rounded-full" />;

  if (!user) {
    return (
      <Button asChild size="sm" variant="ink" className="hidden sm:inline-flex">
        <Link to="/login">Нэвтрэх</Link>
      </Button>
    );
  }

  return (
    <Dropdown>
      <DropdownTrigger
        className="flex size-9 items-center justify-center rounded-full bg-volt-soft text-[13px] font-semibold text-volt"
        aria-label="Хэрэглэгчийн цэс"
      >
        {initials(user.name)}
      </DropdownTrigger>
      <DropdownContent>
        <DropdownLabel>
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="truncate text-[13px] text-muted">{user.email ?? formatPhone(user.phone)}</p>
        </DropdownLabel>
        <DropdownSeparator />
        <DropdownItem onSelect={() => navigate("/account/orders")}>
          <Package /> Миний захиалгууд
        </DropdownItem>
        <DropdownItem onSelect={() => navigate("/account")}>
          <User /> Профайл
        </DropdownItem>
        <DropdownItem onSelect={() => navigate("/account/addresses")}>
          <MapPin /> Хаягууд
        </DropdownItem>
        <DropdownItem onSelect={() => navigate("/wishlist")}>
          <Heart /> Хадгалсан бараа
        </DropdownItem>
        <DropdownSeparator />
        <DropdownItem
          onSelect={() =>
            logout.mutate(undefined, {
              onSuccess: () => {
                toast.success("Системээс гарлаа");
                navigate("/");
              },
            })
          }
        >
          <LogOut /> Гарах
        </DropdownItem>
      </DropdownContent>
    </Dropdown>
  );
}
