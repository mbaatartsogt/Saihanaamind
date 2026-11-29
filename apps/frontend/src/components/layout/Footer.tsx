import { DEFAULT_FOOTER, PAYMENT_METHOD_INFO, type FooterSettings, type PaymentMethod, type PerkIcon } from "@volt/shared";
import {
  BadgeCheck,
  Gift,
  Headset,
  Mail,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Store,
  Truck,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import { MethodMark } from "@/components/checkout/PaymentMethodPicker";
import { usePaymentMethods } from "@/features/orders/hooks";
import { useSiteSettings } from "@/features/site/hooks";
import { cn, STORE_NAME } from "@/lib/utils";
import { activeSocials, SocialLinks } from "./SocialLinks";

export const PERK_ICON_COMPONENTS: Record<PerkIcon, LucideIcon> = {
  shield: ShieldCheck,
  truck: Truck,
  wallet: Wallet,
  refresh: RotateCcw,
  headset: Headset,
  gift: Gift,
  store: Store,
  badge: BadgeCheck,
};

const SHOP_LINKS = [
  { to: "/categories", label: "Бүх ангилал" },
  { to: "/search?sort=newest", label: "Шинэ бараа" },
  { to: "/search?onSale=true", label: "Хямдралтай бараа" },
  { to: "/compare", label: "Бараа харьцуулах" },
];

const ACCOUNT_LINKS = [
  { to: "/account/orders", label: "Миний захиалга" },
  { to: "/wishlist", label: "Хадгалсан бараа" },
  { to: "/account/addresses", label: "Хүргэлтийн хаяг" },
  { to: "/cart", label: "Сагс" },
];

function LinkColumn({ title, links }: { title: string; links: { to: string; label: string }[] }) {
  return (
    <nav aria-label={title}>
      <h2 className="text-[13px] font-semibold text-white">{title}</h2>
      <ul className="mt-4 space-y-2.5">
        {links.map((l) => (
          <li key={l.to}>
            <Link to={l.to} className="text-[14px] text-white/60 transition-colors hover:text-white">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Давуу талын мөр — footer-ийн дээд хэсэг */
function Perks({ perks }: { perks: FooterSettings["perks"] }) {
  if (perks.length === 0) return null;
  return (
    <div className="border-t border-line bg-canvas">
      <ul
        className={cn(
          "mx-auto grid max-w-7xl grid-cols-2 gap-x-5 gap-y-7 px-5 py-8 sm:gap-x-8 lg:px-8 lg:py-9",
          perks.length >= 4 ? "lg:grid-cols-4" : perks.length === 3 ? "lg:grid-cols-3" : "",
        )}
      >
        {perks.map((p, i) => {
          const Icon = PERK_ICON_COMPONENTS[p.icon] ?? ShieldCheck;
          return (
            <li key={i} className="flex flex-col items-start gap-3 sm:flex-row sm:gap-3.5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-volt-soft text-ink" aria-hidden>
                <Icon className="size-[22px]" strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-semibold leading-snug">{p.title}</p>
                {p.text && <p className="mt-1 text-[13.5px] leading-relaxed text-muted">{p.text}</p>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Footer-ийн агуулга — админы урьдчилан харах хэсэгт ч ашиглана */
export function FooterContent({ footer, methods }: { footer: FooterSettings; methods?: PaymentMethod[] }) {
  const hasSocials = activeSocials(footer.socials).length > 0;
  const tel = footer.phone.replace(/[^\d+]/g, "");
  const hasContact = footer.phone || footer.email || footer.address || footer.hours.length > 0;

  return (
    <footer className="mt-auto">
      <Perks perks={footer.perks} />

      <div className="relative overflow-hidden bg-[#0b0d12] text-white">
        {/* Дээд талын нимгэн гэрэл */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -top-40 left-1/2 h-72 w-[60rem] -translate-x-1/2 rounded-full bg-[#2f6bff]/10 blur-3xl"
          aria-hidden
        />

        <div className="relative mx-auto grid max-w-7xl grid-cols-2 gap-x-8 gap-y-10 px-5 py-14 lg:grid-cols-[1.35fr_0.8fr_0.8fr_1.25fr] lg:px-8">
          {/* Брэнд */}
          <div className="col-span-2 lg:col-span-1">
            <Link to="/" className="inline-flex items-center gap-2.5 rounded-md" aria-label={`${STORE_NAME} нүүр хуудас`}>
              <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
                <rect width="32" height="32" rx="8" className="fill-volt" />
                <path d="M18.5 5 9 18h6l-1.5 9L23 14h-6l1.5-9Z" className="fill-volt-ink" />
              </svg>
              <span className="text-[20px] font-semibold tracking-[-0.03em]">{STORE_NAME}</span>
            </Link>
            {footer.about && <p className="mt-4 max-w-sm text-[14px] leading-relaxed text-white/60">{footer.about}</p>}
            {hasSocials && (
              <div className="mt-7">
                <p className="text-[13px] font-semibold text-white">Биднийг дагаарай</p>
                <SocialLinks
                  socials={footer.socials}
                  variant="pill"
                  className="mt-3"
                  itemClassName="border border-white/12 bg-white/[0.04] text-white/80 hover:border-white/30 hover:bg-white/10 hover:text-white"
                />
              </div>
            )}
          </div>

          <LinkColumn title="Дэлгүүр" links={SHOP_LINKS} />
          <LinkColumn title="Миний бүртгэл" links={ACCOUNT_LINKS} />

          {/* Холбоо барих */}
          {hasContact && (
            <div className="col-span-2 lg:col-span-1">
              <h2 className="text-[13px] font-semibold text-white">Холбоо барих</h2>
              <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                {footer.phone && (
                  <a href={`tel:${tel}`} className="group block">
                    <span className="block text-[12.5px] text-white/50">Лавлах утас</span>
                    <span className="mt-0.5 block text-[26px] font-semibold tracking-[-0.02em] tabular-nums group-hover:text-volt">
                      {footer.phone}
                    </span>
                  </a>
                )}
                {(footer.email || footer.address) && (
                  <ul className={cn("space-y-2.5 text-[14px] text-white/70", footer.phone && "mt-4")}>
                    {footer.email && (
                      <li className="flex items-start gap-2.5">
                        <Mail className="mt-0.5 size-4 shrink-0 text-white/45" aria-hidden />
                        <a className="break-all hover:text-white" href={`mailto:${footer.email}`}>
                          {footer.email}
                        </a>
                      </li>
                    )}
                    {footer.address && (
                      <li className="flex items-start gap-2.5">
                        <MapPin className="mt-0.5 size-4 shrink-0 text-white/45" aria-hidden />
                        <span>{footer.address}</span>
                      </li>
                    )}
                  </ul>
                )}
                {footer.hours.length > 0 && (
                  <dl className="mt-4 space-y-1.5 border-t border-white/10 pt-4 text-[13.5px]">
                    {footer.hours.map((h, i) => (
                      <div key={i} className="flex justify-between gap-4">
                        <dt className="text-white/55">{h.label}</dt>
                        <dd className="text-right font-medium tabular-nums text-white/90">{h.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="relative border-t border-white/10">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
            <p className="text-[13px] text-white/50">
              © {new Date().getFullYear()} {STORE_NAME}. {footer.copyright}
            </p>
            {methods && methods.length > 0 && (
              <ul className="flex flex-wrap items-center gap-2" aria-label="Төлбөрийн хэрэгсэл">
                {methods.map((m) => (
                  <li
                    key={m}
                    className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] py-1 pl-1 pr-2.5 text-[12.5px] font-medium text-white/80"
                  >
                    <MethodMark
                      method={m}
                      className={cn(
                        "size-6 rounded-md [&_svg]:size-3.5",
                        (m === "CARD" || m === "BANK_TRANSFER") && "bg-white/15 text-white",
                      )}
                    />
                    {PAYMENT_METHOD_INFO[m].label}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}

export function useFooterMethods(): PaymentMethod[] | undefined {
  const { data } = usePaymentMethods();
  return data?.map((m) => m.method);
}

export function Footer() {
  const { data } = useSiteSettings();
  const methods = useFooterMethods();
  return <FooterContent footer={data?.footer ?? DEFAULT_FOOTER} methods={methods} />;
}
