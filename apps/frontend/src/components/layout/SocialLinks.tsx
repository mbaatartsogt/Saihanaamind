import { SOCIAL_KEYS, SOCIAL_LABELS, type FooterSettings, type SocialKey } from "@volt/shared";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Сошиал сүлжээний энгийн дүрс (lucide-д брэндийн дүрс байхгүй) */
export const SOCIAL_ICONS: Record<SocialKey, ReactNode> = {
  facebook: <path d="M14 8.5V6.8c0-.8.2-1.3 1.4-1.3H17V2.6c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v1.9H8v3.2h2.6V21H14v-9.3h2.6l.4-3.2Z" />,
  instagram: (
    <path
      fillRule="evenodd"
      d="M7.8 2h8.4A5.8 5.8 0 0 1 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8A5.8 5.8 0 0 1 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2Zm0 2A3.8 3.8 0 0 0 4 7.8v8.4A3.8 3.8 0 0 0 7.8 20h8.4a3.8 3.8 0 0 0 3.8-3.8V7.8A3.8 3.8 0 0 0 16.2 4H7.8ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm5.3-3.1a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4Z"
    />
  ),
  youtube: (
    <path
      fillRule="evenodd"
      d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8c1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8ZM10 15.1V8.9l5.2 3.1-5.2 3.1Z"
    />
  ),
  tiktok: <path d="M16.6 2h-3.3v13.4a2.9 2.9 0 1 1-2.1-2.8V9.2a6.2 6.2 0 1 0 5.4 6.2V8.7a7.6 7.6 0 0 0 4.4 1.4V6.8a4.4 4.4 0 0 1-4.4-4.4V2Z" />,
  x: <path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.2-8.3L1.8 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z" />,
  threads: (
    <path d="M16.9 11.2c-.1 0-.2-.1-.3-.1-.2-3-1.8-4.7-4.6-4.7-1.7 0-3.1.7-3.9 2l1.6 1c.6-.9 1.5-1.1 2.3-1.1 1 0 1.7.3 2.1.8.3.4.5.9.6 1.6-.8-.1-1.7-.2-2.7-.1-2.7.2-4.4 1.7-4.3 3.9.1 1.1.6 2 1.5 2.6.8.5 1.8.8 2.8.7 1.4-.1 2.5-.6 3.2-1.6.6-.8.9-1.7 1-2.9.7.4 1.2.9 1.4 1.6.5 1.1.5 2.9-1 4.4-1.3 1.3-2.9 1.9-5.3 1.9-2.6 0-4.6-.9-5.9-2.5-1.2-1.5-1.8-3.7-1.9-6.5.1-2.8.7-5 1.9-6.5 1.3-1.6 3.3-2.5 5.9-2.5 2.7 0 4.7.9 6 2.5.7.8 1.2 1.8 1.5 3l1.9-.5c-.4-1.5-1-2.7-1.9-3.8C17.4 2.2 14.9 1.1 11.8 1h-.1C8.6 1.1 6.2 2.2 4.6 4.2 3.2 6 2.4 8.5 2.4 11.6v.1c0 3.1.8 5.6 2.2 7.4 1.6 2 4 3.1 7.1 3.1h.1c2.8 0 4.7-.8 6.3-2.3 2.1-2.1 2-4.7 1.3-6.3-.5-1.2-1.4-2.1-2.5-2.4Zm-4.8 4.5c-1.2.1-2.4-.5-2.5-1.5 0-.8.6-1.7 2.4-1.8h.6c.6 0 1.2.1 1.8.2-.2 2.6-1.4 3-2.3 3.1Z" />
  ),
};

/** Бөглөсөн сошиал хаягууд */
export function activeSocials(socials: FooterSettings["socials"]): SocialKey[] {
  return SOCIAL_KEYS.filter((k) => socials[k]);
}

export function SocialIcon({ name, className }: { name: SocialKey; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-[18px] fill-current", className)} aria-hidden>
      {SOCIAL_ICONS[name]}
    </svg>
  );
}

/** Сошиал холбоосууд — дугуй товч (variant="icon") эсвэл нэртэй (variant="pill") */
export function SocialLinks({
  socials,
  variant = "icon",
  className,
  itemClassName,
}: {
  socials: FooterSettings["socials"];
  variant?: "icon" | "pill";
  className?: string;
  itemClassName?: string;
}) {
  const keys = activeSocials(socials);
  if (keys.length === 0) return null;
  return (
    <ul className={cn("flex flex-wrap gap-2", className)} aria-label="Сошиал хаягууд">
      {keys.map((k) => (
        <li key={k}>
          <a
            href={socials[k]}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={variant === "icon" ? SOCIAL_LABELS[k] : undefined}
            title={SOCIAL_LABELS[k]}
            className={cn(
              "flex items-center justify-center transition-colors",
              variant === "icon" ? "size-9 rounded-full" : "h-10 gap-2 rounded-full pl-3 pr-4 text-[13.5px] font-medium",
              itemClassName,
            )}
          >
            <SocialIcon name={k} className={variant === "pill" ? "size-4" : undefined} />
            {variant === "pill" && SOCIAL_LABELS[k]}
          </a>
        </li>
      ))}
    </ul>
  );
}
