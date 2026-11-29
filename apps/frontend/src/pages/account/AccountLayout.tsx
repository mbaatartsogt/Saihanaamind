import { formatPhone } from "@volt/shared";
import { MapPin, Package, User } from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import { useMe } from "@/features/auth/hooks";
import { cn } from "@/lib/utils";

const LINKS = [
  { to: "/account/orders", label: "Захиалга", icon: Package, end: false },
  { to: "/account", label: "Профайл", icon: User, end: true },
  { to: "/account/addresses", label: "Хаягууд", icon: MapPin, end: false },
];

export default function AccountLayout() {
  const { data: user } = useMe();

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8 lg:px-8 lg:py-12">
      <h1 className="text-[28px] font-semibold tracking-[-0.03em] sm:text-[34px]">
        Сайн байна уу, {user?.name.split(" ")[0]}
      </h1>
      <p className="mt-1 text-muted">{user?.email ?? formatPhone(user?.phone)}</p>

      <div className="mt-8 grid gap-8 md:grid-cols-[220px_1fr] lg:gap-12">
        <nav aria-label="Бүртгэлийн цэс" className="-mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
          <ul className="flex gap-2 md:flex-col md:gap-1">
            {LINKS.map(({ to, label, icon: Icon, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-2.5 whitespace-nowrap rounded-full px-4 py-2.5 text-[15px] font-medium transition-colors md:rounded-md",
                      isActive ? "bg-ink text-canvas md:bg-surface md:text-ink" : "bg-surface text-muted hover:text-ink md:bg-transparent md:hover:bg-surface",
                    )
                  }
                >
                  <Icon className="size-[18px]" aria-hidden />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
