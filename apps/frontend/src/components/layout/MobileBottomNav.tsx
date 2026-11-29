import { Heart, Home, LayoutGrid, ShoppingBag, User } from "lucide-react";
import { NavLink } from "react-router-dom";
import { useMe } from "@/features/auth/hooks";
import { useCartCount } from "@/features/cart/hooks";
import { cn } from "@/lib/utils";

export function MobileBottomNav() {
  const { data: user } = useMe();
  const cartCount = useCartCount();
  const items = [
    { to: "/", label: "Нүүр", icon: Home, end: true },
    { to: "/categories", label: "Ангилал", icon: LayoutGrid, end: false },
    { to: "/cart", label: "Сагс", icon: ShoppingBag, end: false, badge: cartCount },
    { to: "/wishlist", label: "Хадгалсан", icon: Heart, end: false },
    { to: user ? "/account" : "/login", label: user ? "Би" : "Нэвтрэх", icon: User, end: false },
  ];

  return (
    <nav
      aria-label="Доод цэс"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line/70 bg-canvas/92 backdrop-blur-xl pb-safe md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {items.map(({ to, label, icon: Icon, end, badge }) => (
          <li key={label}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                cn("flex h-15 flex-col items-center justify-center gap-1 text-[11px] font-medium", isActive ? "text-volt" : "text-muted")
              }
            >
              <span className="relative">
                <Icon className="size-[22px]" strokeWidth={1.8} aria-hidden />
                {badge ? (
                  <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-volt px-1 text-[10px] font-semibold text-volt-ink">
                    {badge > 99 ? "99+" : badge}
                  </span>
                ) : null}
              </span>
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
