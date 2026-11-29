import * as DialogPrimitive from "@radix-ui/react-dialog";
import { DEFAULT_FOOTER } from "@volt/shared";
import {
  ChevronDown,
  Flame,
  Heart,
  Phone,
  Search,
  ShoppingBag,
  Truck,
  X,
} from "lucide-react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { SearchBox } from "@/components/catalog/SearchBox";
import { useCartCount } from "@/features/cart/hooks";
import {
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownLabel,
  DropdownSeparator,
  DropdownTrigger,
} from "@/components/ui/dropdown";
import {
  spotlightCategorySlugs,
  useCategories,
  useSpotlights,
} from "@/features/catalog/hooks";
import { cn } from "@/lib/utils";
import { useSiteSettings } from "@/features/site/hooks";
import { Logo } from "./Logo";
import { SocialLinks } from "./SocialLinks";
import { ThemeToggle } from "./ThemeToggle";
import { UserMenu } from "./UserMenu";

export function CartButton({ className }: { className?: string }) {
  const count = useCartCount();
  return (
    <Link
      to="/cart"
      className={cn(
        "relative inline-flex size-10 items-center justify-center rounded-full text-ink hover:bg-surface",
        className,
      )}
      aria-label={count ? `Сагс, ${count} бараа` : "Сагс"}
    >
      <ShoppingBag className="size-[20px]" strokeWidth={1.8} />
      {count > 0 && (
        <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-volt px-1 text-[11px] font-semibold text-volt-ink tabular-nums">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}

function MobileSearch() {
  const [open, setOpen] = useState(false);
  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Trigger
        className="inline-flex size-10 items-center justify-center rounded-full text-ink hover:bg-surface md:hidden"
        aria-label="Хайх"
      >
        <Search className="size-[20px]" strokeWidth={1.8} />
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content className="fixed inset-0 z-50 overflow-y-auto bg-canvas p-4 pt-3 data-[state=open]:animate-[fade-in_120ms_ease-out]">
          <DialogPrimitive.Title className="sr-only">
            Бараа хайх
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">
            Бараа, брэнд, ангиллын нэрээр хайна
          </DialogPrimitive.Description>
          <div className="flex items-start gap-2">
            <SearchBox
              className="flex-1"
              autoFocus
              variant="page"
              onDone={() => setOpen(false)}
            />
            <DialogPrimitive.Close
              className="mt-1 flex size-10 items-center justify-center rounded-full hover:bg-surface"
              aria-label="Хаах"
            >
              <X className="size-5" />
            </DialogPrimitive.Close>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

interface NavEntry {
  key: string;
  label: string;
  /** Цэсний толгой хэсгийн тайлбар */
  caption: string;
  items: { key: string; label: string; to: string; count?: number }[];
  all: { label: string; to: string };
}

const navTrigger =
  "inline-flex h-12 items-center gap-1 whitespace-nowrap text-[14px] text-ink/75 outline-none transition-colors hover:text-ink focus-visible:text-ink data-[state=open]:text-ink [&>svg]:size-3.5 [&>svg]:text-muted [&>svg]:transition-transform data-[state=open]:[&>svg]:rotate-180";

function NavMenu({ entry }: { entry: NavEntry }) {
  return (
    <Dropdown modal={false}>
      <DropdownTrigger className={navTrigger}>
        {entry.label}
        <ChevronDown aria-hidden />
      </DropdownTrigger>
      <DropdownContent align="start" sideOffset={0} className="w-64">
        <DropdownLabel>
          <span className="block text-sm font-semibold">{entry.label}</span>
          <span className="text-xs text-muted">{entry.caption}</span>
        </DropdownLabel>
        <DropdownSeparator />
        {entry.items.map((it) => (
          <DropdownItem key={it.key} asChild>
            <Link to={it.to} className="justify-between">
              <span>{it.label}</span>
              {it.count !== undefined && (
                <span className="text-xs tabular-nums text-muted">
                  {it.count}
                </span>
              )}
            </Link>
          </DropdownItem>
        ))}
        <DropdownSeparator />
        <DropdownItem asChild>
          <Link to={entry.all.to} className="font-medium">
            {entry.all.label}
          </Link>
        </DropdownItem>
      </DropdownContent>
    </Dropdown>
  );
}

/** Багтахгүй үлдсэн цэсүүдийг "Бусад" дотор */
function MoreMenu({ entries }: { entries: NavEntry[] }) {
  return (
    <Dropdown modal={false}>
      <DropdownTrigger className={navTrigger}>
        Бусад
        <ChevronDown aria-hidden />
      </DropdownTrigger>
      <DropdownContent align="end" sideOffset={0} className="w-60">
        {entries.map((e) => (
          <DropdownItem key={e.key} asChild>
            <Link to={e.all.to}>{e.label}</Link>
          </DropdownItem>
        ))}
      </DropdownContent>
    </Dropdown>
  );
}

function useNavEntries(): NavEntry[] {
  const { data: categories } = useCategories();
  const { data: spotlights } = useSpotlights();
  return useMemo(() => {
    const featured = spotlightCategorySlugs(spotlights);
    const isFeatured = (c: { slug: string; children: { slug: string }[] }) =>
      featured.has(c.slug) || c.children.some((ch) => featured.has(ch.slug));

    const brandEntries: NavEntry[] = (spotlights ?? []).map((sp) => ({
      key: `b-${sp.brand.id}`,
      label: sp.brand.name,
      caption: `Албан ёсны баталгаатай ${sp.productCount} бараа`,
      items: sp.categories.map((c) => ({
        key: c.id,
        label: c.name,
        to: `/category/${c.slug}?brand=${sp.brand.slug}`,
        count: c.productCount,
      })),
      all: {
        label: `Бүх ${sp.brand.name} бараа`,
        to: `/search?brand=${sp.brand.slug}&sort=popular`,
      },
    }));

    /**
     * Давхардал арилгах: дэд ангиллуудын тал нь буюу түүнээс олон нь брэндийн цэсэнд аль хэдийн
     * байгаа ангиллыг (жишээ нь IQMeet ≈ Хурлын төхөөрөмж, Anker ≈ Дагалдах хэрэгсэл) дээд цэснээс хасна.
     * Тэд "Бүх ангилал" хуудсанд хэвээр харагдана.
     */
    const duplicatesBrand = (c: {
      slug: string;
      children: { slug: string }[];
    }) => {
      const slugs = c.children.length
        ? c.children.map((ch) => ch.slug)
        : [c.slug];
      const covered = slugs.filter((slug) => featured.has(slug)).length;
      return covered > 0 && covered * 2 >= slugs.length;
    };

    // Онцлох брэндийн бараатай ангиллууд эхэнд (тогтвортой эрэмбэ)
    const categoryEntries: NavEntry[] = [...(categories ?? [])]
      .filter((c) => !duplicatesBrand(c))
      .sort((a, b) => Number(isFeatured(b)) - Number(isFeatured(a)))
      .map((c) => ({
        key: `c-${c.id}`,
        label: c.name,
        caption: `${c.productCount} бараа`,
        items: c.children.map((ch) => ({
          key: ch.id,
          label: ch.name,
          to: `/category/${ch.slug}`,
        })),
        all: {
          label: `Бүх ${c.name.toLowerCase()}`,
          to: `/category/${c.slug}`,
        },
      }));

    return [...brandEntries, ...categoryEntries];
  }, [categories, spotlights]);
}

const NAV_GAP = 28;

function CategoryNav() {
  const entries = useNavEntries();
  const rowRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLUListElement>(null);
  const [visibleCount, setVisibleCount] = useState(Infinity);

  // Өргөнд багтах цэсний тоог хэмжинэ (үлдсэн нь "Бусад" руу)
  useLayoutEffect(() => {
    const row = rowRef.current;
    const measure = measureRef.current;
    if (!row || !measure) return;
    const compute = () => {
      const widths = [...measure.children].map(
        (el) => (el as HTMLElement).offsetWidth,
      );
      const more = widths.pop() ?? 0; // сүүлийнх нь "Бусад"
      const available = row.clientWidth;
      const total = widths.reduce((a, w) => a + w + NAV_GAP, 0);
      if (total <= available) return setVisibleCount(widths.length);
      let used = more;
      let n = 0;
      for (const w of widths) {
        if (used + NAV_GAP + w > available) break;
        used += NAV_GAP + w;
        n++;
      }
      setVisibleCount(n);
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(row);
    return () => ro.disconnect();
  }, [entries]);

  const shown = entries.slice(0, visibleCount);
  const rest = entries.slice(visibleCount);

  return (
    <nav
      aria-label="Үндсэн цэс"
      className="hidden border-t border-line/70 lg:block"
    >
      <div className="mx-auto flex h-12 max-w-7xl items-center gap-7 px-8">
        <div ref={rowRef} className="relative min-w-0 flex-1">
          {/* Хэмжих зориулалттай, харагдахгүй мөр */}
          <ul
            ref={measureRef}
            aria-hidden
            className="pointer-events-none invisible absolute left-0 top-0 flex"
          >
            {entries.map((e) => (
              <li key={e.key} className={navTrigger}>
                {e.label}
                <ChevronDown />
              </li>
            ))}
            <li className={navTrigger}>
              Бусад
              <ChevronDown />
            </li>
          </ul>
          <ul className="flex items-center" style={{ gap: NAV_GAP }}>
            {shown.map((e) => (
              <li key={e.key}>
                <NavMenu entry={e} />
              </li>
            ))}
            {rest.length > 0 && (
              <li>
                <MoreMenu entries={rest} />
              </li>
            )}
          </ul>
        </div>
        <NavLink
          to="/categories"
          className="shrink-0 whitespace-nowrap text-[14px] text-ink/75 hover:text-ink"
        >
          Бүх ангилал
        </NavLink>
        <NavLink
          to="/search?onSale=true"
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-sale/10 px-3 py-1 text-[13.5px] font-semibold text-sale transition-colors hover:bg-sale/15"
        >
          <Flame className="size-3.5" aria-hidden />
          Хямдрал
        </NavLink>
      </div>
    </nav>
  );
}

/** Дээд нимгэн мөр — хүргэлтийн мэдээлэл, утас, сошиал (компьютер дээр) */
function TopBar() {
  const { data } = useSiteSettings();
  const footer = data?.footer ?? DEFAULT_FOOTER;
  const delivery =
    footer.perks.find((p) => p.icon === "truck") ?? footer.perks[0];
  const tel = footer.phone.replace(/[^\d+]/g, "");
  return (
    <div className="hidden bg-[#0b0d12] text-white/75 lg:block">
      <div className="mx-auto flex h-9 max-w-7xl items-center gap-6 px-8 text-[12.5px]">
        {delivery && (
          <p className="flex min-w-0 items-center gap-2 truncate">
            <Truck className="size-3.5 shrink-0 text-volt" aria-hidden />
            <span className="font-medium text-white">{delivery.title}</span>
            {delivery.text && (
              <span className="truncate text-white/55">{delivery.text}</span>
            )}
          </p>
        )}
        <div className="ml-auto flex shrink-0 items-center gap-5">
          {footer.phone && (
            <a
              href={`tel:${tel}`}
              className="inline-flex items-center gap-1.5 tabular-nums hover:text-white"
            >
              <Phone className="size-3.5" aria-hidden />
              {footer.phone}
            </a>
          )}
          <SocialLinks
            socials={footer.socials}
            className="gap-0.5"
            itemClassName="size-7 text-white/60 hover:bg-white/10 hover:text-white [&_svg]:size-3.5"
          />
        </div>
      </div>
    </div>
  );
}

export function Header() {
  return (
    <>
      <TopBar />
      <header className="sticky top-0 z-40 border-b border-line/70 bg-canvas/85 backdrop-blur-xl backdrop-saturate-150">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-5 lg:gap-8 lg:px-8">
          <Logo />
          <SearchBox className="mx-auto hidden w-full max-w-xl md:block" />
          <div className="flex-1 md:hidden" />
          <div className="flex items-center gap-0.5">
            <MobileSearch />
            <ThemeToggle />
            <Link
              to="/wishlist"
              className="hidden size-10 items-center justify-center rounded-full text-ink hover:bg-surface md:inline-flex"
              aria-label="Хадгалсан бараа"
            >
              <Heart className="size-[20px]" strokeWidth={1.8} />
            </Link>
            <CartButton />
            <div className="ml-1 hidden md:block">
              <UserMenu />
            </div>
          </div>
        </div>
        <CategoryNav />
      </header>
    </>
  );
}
