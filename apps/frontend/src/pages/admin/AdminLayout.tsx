import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  BadgePercent,
  ExternalLink,
  FolderTree,
  GalleryHorizontal,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Package,
  ReceiptText,
  Search,
  Settings,
  Tags,
  Users,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, matchPath, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from "react-router-dom";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { initials } from "@/components/layout/UserMenu";
import { useAdminDashboard } from "@/features/admin/api";
import { ADMIN_LOGIN_PATH, useAdminLogout, useAdminMe } from "@/features/admin/auth";
import { cn, STORE_NAME } from "@/lib/utils";

type NavItem = { to: string; label: string; icon: typeof Package; end?: boolean; badge?: number; tone?: "alert" | "info" };
type NavGroup = { label: string; items: NavItem[] };

function useNav(): NavGroup[] {
  // Анхаарах зүйлсийн тоо (dashboard-ийн өгөгдлөөс)
  const { data } = useAdminDashboard(30);
  return [
    {
      label: "Борлуулалт",
      items: [
        { to: "/admin", label: "Хянах самбар", icon: LayoutDashboard, end: true },
        {
          to: "/admin/orders",
          label: "Захиалга",
          icon: ReceiptText,
          badge: data ? data.attentionOrders || data.toShip : undefined,
          tone: data?.attentionOrders ? "alert" : "info",
        },
      ],
    },
    {
      label: "Каталог",
      items: [
        { to: "/admin/products", label: "Бараа", icon: Package, badge: data?.lowStockTotal || undefined, tone: "alert" },
        { to: "/admin/categories", label: "Ангилал", icon: FolderTree },
        { to: "/admin/brands", label: "Брэнд", icon: Tags },
      ],
    },
    {
      label: "Маркетинг",
      items: [
        { to: "/admin/coupons", label: "Купон", icon: BadgePercent },
        { to: "/admin/banners", label: "Banner", icon: GalleryHorizontal },
        { to: "/admin/reviews", label: "Сэтгэгдэл", icon: MessageSquareText, badge: data?.pendingReviews || undefined, tone: "info" },
      ],
    },
    {
      label: "Систем",
      items: [
        { to: "/admin/users", label: "Хэрэглэгч", icon: Users },
        { to: "/admin/settings", label: "Тохиргоо", icon: Settings },
      ],
    },
  ];
}

/** Одоогийн хуудасны нэр (дээд мөрөнд) */
const TITLES: [string, string][] = [
  ["/admin/products/new", "Шинэ бараа"],
  ["/admin/products/:id", "Бараа засах"],
  ["/admin/products", "Бараа"],
  ["/admin/orders/:n", "Захиалгын дэлгэрэнгүй"],
  ["/admin/orders", "Захиалга"],
  ["/admin/categories", "Ангилал"],
  ["/admin/brands", "Брэнд"],
  ["/admin/coupons", "Купон"],
  ["/admin/banners", "Banner"],
  ["/admin/reviews", "Сэтгэгдэл"],
  ["/admin/users", "Хэрэглэгч"],
  ["/admin/settings", "Тохиргоо"],
  ["/admin", "Хянах самбар"],
];

function usePageName() {
  const { pathname } = useLocation();
  return TITLES.find(([pattern]) => matchPath({ path: pattern, end: true }, pathname))?.[1] ?? "Удирдлага";
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const groups = useNav();
  return (
    <div className="space-y-6">
      {groups.map((g) => (
        <div key={g.label}>
          <p className="mb-1.5 px-3 text-[12px] font-medium text-white/40">{g.label}</p>
          <ul className="space-y-0.5">
            {g.items.map((it) => (
              <li key={it.to}>
                <NavLink
                  to={it.to}
                  end={it.end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] transition-colors",
                      isActive ? "bg-white/[0.08] font-medium text-white" : "text-white/65 hover:bg-white/[0.04] hover:text-white",
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={cn("absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-[#6382ff] transition-opacity", isActive ? "opacity-100" : "opacity-0")}
                        aria-hidden
                      />
                      <it.icon className={cn("size-[18px] shrink-0", isActive ? "text-[#8da3ff]" : "")} strokeWidth={1.8} aria-hidden />
                      <span className="flex-1">{it.label}</span>
                      {it.badge ? (
                        <span
                          className={cn(
                            "min-w-6 rounded-full px-1.5 py-0.5 text-center text-[11px] font-semibold tabular-nums",
                            it.tone === "alert" ? "bg-[#ff5a64]/20 text-[#ff8f96]" : "bg-[#6382ff]/20 text-[#a9b8ff]",
                          )}
                        >
                          {it.badge > 99 ? "99+" : it.badge}
                        </span>
                      ) : null}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function Brand() {
  return (
    <Link to="/admin" className="flex items-center gap-2.5 rounded-lg px-3 py-1" aria-label="Хянах самбар">
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden>
        <rect width="32" height="32" rx="9" fill="#2b50ec" />
        <path d="M18.5 5 9 18h6l-1.5 9L23 14h-6l1.5-9Z" fill="#fff" />
      </svg>
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-[15px] font-semibold tracking-[-0.02em] text-white">{STORE_NAME}</span>
        <span className="block text-[12px] text-white/45">Удирдлагын самбар</span>
      </span>
    </Link>
  );
}

/** Доод хэсэг: админы мэдээлэл, гарах */
function SidebarUser() {
  const { data: user } = useAdminMe();
  const logout = useAdminLogout();
  const navigate = useNavigate();
  if (!user) return null;
  return (
    <div className="flex items-center gap-3 rounded-xl bg-white/[0.04] p-2.5">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#2b50ec] text-[13px] font-semibold text-white">
        {initials(user.name)}
      </span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate text-[13px] font-medium text-white">{user.name}</span>
        <span className="block truncate text-[12px] text-white/45">{user.email}</span>
      </span>
      <button
        type="button"
        onClick={() => logout.mutate(undefined, { onSettled: () => navigate(ADMIN_LOGIN_PATH, { replace: true }) })}
        className="rounded-lg p-2 text-white/55 transition-colors hover:bg-white/[0.08] hover:text-white"
        aria-label="Гарах"
        title="Гарах"
      >
        <LogOut className="size-4" />
      </button>
    </div>
  );
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <>
      <div className="px-1 pb-6 pt-1">
        <Brand />
      </div>
      <nav aria-label="Админ цэс" className="-mx-1 flex-1 overflow-y-auto px-1 [scrollbar-width:thin]">
        <NavList onNavigate={onNavigate} />
      </nav>
      <div className="mt-4 space-y-2 border-t border-white/[0.06] pt-4">
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] text-white/55 transition-colors hover:bg-white/[0.04] hover:text-white"
        >
          <ExternalLink className="size-4" aria-hidden /> Дэлгүүр үзэх
        </a>
        <SidebarUser />
      </div>
    </>
  );
}

function MobileNav() {
  const [open, setOpen] = useState(false);
  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Trigger className="flex size-10 items-center justify-center rounded-full hover:bg-surface lg:hidden" aria-label="Цэс нээх">
        <Menu className="size-5" />
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-[fade-in_150ms_ease-out]" />
        <DialogPrimitive.Content className="fixed inset-y-0 left-0 z-50 flex w-[280px] max-w-[85vw] flex-col bg-[#0b0d12] p-4 shadow-2xl focus:outline-none">
          <DialogPrimitive.Title className="sr-only">Админ цэс</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">Админ самбарын хэсгүүд</DialogPrimitive.Description>
          <DialogPrimitive.Close className="absolute right-3 top-4 rounded-full p-2 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Хаах">
            <X className="size-5" />
          </DialogPrimitive.Close>
          <SidebarBody onNavigate={() => setOpen(false)} />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/**
 * Нэг хайлт: захиалгын дугаар шиг бол захиалга руу, бусад үед бараа хайна.
 * "/" товчоор шууд хайлт руу шилжинэ.
 */
function QuickSearch() {
  const navigate = useNavigate();
  const ref = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) && !target.isContentEditable) {
        e.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const v = q.trim();
    if (!v) return;
    const isOrder = /^[A-Z]{1,4}\d{6,}$/i.test(v) || /^\d{8}$/.test(v) || v.includes("@");
    navigate(isOrder ? `/admin/orders?q=${encodeURIComponent(v)}` : `/admin/products?q=${encodeURIComponent(v)}`);
    setQ("");
    ref.current?.blur();
  };

  return (
    <form onSubmit={submit} role="search" className="relative hidden w-full max-w-sm md:block">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
      <input
        ref={ref}
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Захиалгын дугаар, утас, бараа хайх"
        aria-label="Захиалга, бараа хайх"
        className="h-10 w-full rounded-full border border-line bg-surface pl-9 pr-10 text-[14px] text-ink placeholder:text-muted/80 focus-visible:border-volt focus-visible:bg-canvas focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-volt/15"
      />
      <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded border border-line px-1.5 text-[11px] text-muted" aria-hidden>
        /
      </kbd>
    </form>
  );
}

export default function AdminLayout() {
  const pageName = usePageName();
  return (
    <div className="min-h-dvh bg-surface lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <a href="#admin-main" className="sr-only z-50 rounded-full bg-volt px-4 py-2 text-volt-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-3">
        Үндсэн агуулга руу шилжих
      </a>

      <aside className="sticky top-0 hidden h-dvh flex-col bg-[#0b0d12] px-3 py-4 lg:flex">
        <SidebarBody />
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-canvas/85 px-4 backdrop-blur-xl lg:px-8">
          <MobileNav />
          <p className="shrink-0 text-[15px] font-semibold lg:min-w-40">{pageName}</p>
          <div className="flex flex-1 justify-center">
            <QuickSearch />
          </div>
          <ThemeToggle />
        </header>
        <main id="admin-main" className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
      <ScrollRestoration />
    </div>
  );
}
