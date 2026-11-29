import { Outlet, ScrollRestoration } from "react-router-dom";
import { CompareTray } from "@/components/catalog/CompareTray";
import { CartSync } from "@/features/cart/hooks";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { MobileBottomNav } from "./MobileBottomNav";

export function RootLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-volt px-4 py-2 text-volt-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-3"
      >
        Үндсэн агуулга руу шилжих
      </a>
      <Header />
      <main id="main" className="flex flex-1 flex-col [&>*]:w-full">
        <Outlet />
      </main>
      <Footer />
      <div className="h-15 bg-[#0b0d12] md:hidden" aria-hidden />
      <MobileBottomNav />
      <CompareTray />
      <CartSync />
      <ScrollRestoration />
    </div>
  );
}
