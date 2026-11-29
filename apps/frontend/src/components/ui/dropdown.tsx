import * as DropdownPrimitive from "@radix-ui/react-dropdown-menu";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/utils";

export const Dropdown = DropdownPrimitive.Root;
export const DropdownTrigger = DropdownPrimitive.Trigger;

export function DropdownContent({ children, className, ...props }: ComponentPropsWithoutRef<typeof DropdownPrimitive.Content>) {
  return (
    <DropdownPrimitive.Portal>
      <DropdownPrimitive.Content
        sideOffset={8}
        align="end"
        className={cn(
          "z-50 min-w-56 rounded-lg border border-line bg-canvas p-1.5 shadow-xl shadow-black/5 data-[state=open]:animate-[fade-in_120ms_ease-out]",
          className,
        )}
        {...props}
      >
        {children}
      </DropdownPrimitive.Content>
    </DropdownPrimitive.Portal>
  );
}

export function DropdownItem({
  children,
  className,
  ...props
}: ComponentPropsWithoutRef<typeof DropdownPrimitive.Item> & { children: ReactNode }) {
  return (
    <DropdownPrimitive.Item
      className={cn(
        "flex cursor-pointer select-none items-center gap-2.5 rounded-md px-3 py-2 text-sm outline-none data-[highlighted]:bg-surface [&_svg]:size-4 [&_svg]:text-muted",
        className,
      )}
      {...props}
    >
      {children}
    </DropdownPrimitive.Item>
  );
}

export const DropdownSeparator = () => <DropdownPrimitive.Separator className="my-1.5 h-px bg-line" />;
export const DropdownLabel = ({ children }: { children: ReactNode }) => (
  <DropdownPrimitive.Label className="px-3 py-2">{children}</DropdownPrimitive.Label>
);
