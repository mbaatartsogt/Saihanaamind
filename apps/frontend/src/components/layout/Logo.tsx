import { Link } from "react-router-dom";
import { cn, STORE_NAME } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link to="/" className={cn("inline-flex items-center gap-2 rounded-md", className)} aria-label={`${STORE_NAME} нүүр хуудас`}>
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
        <rect width="32" height="32" rx="8" className="fill-volt" />
        <path d="M18.5 5 9 18h6l-1.5 9L23 14h-6l1.5-9Z" className="fill-volt-ink" />
      </svg>
      <span className="text-[19px] font-semibold tracking-[-0.03em]">{STORE_NAME}</span>
    </Link>
  );
}
