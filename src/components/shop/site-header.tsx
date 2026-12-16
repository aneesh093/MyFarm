import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { CartButton } from "@/components/cart/cart-button";
import { AccountMenu } from "@/components/account/account-menu";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-10 border-b border-stone-200/70 bg-cream/90 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
        <Logo />
        <div className="flex items-center gap-4">
          <p className="hidden text-sm text-stone-600 lg:block">100% organic · Pay on delivery</p>
          <Suspense fallback={<span className="w-16" />}>
            <AccountMenu />
          </Suspense>
          <CartButton />
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-stone-200 bg-cream-dark/60">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-stone-600 sm:flex-row sm:justify-between">
        <p>Grown on our own land, without chemical fertilisers or sprays.</p>
        <p>© MyFarm</p>
      </div>
    </footer>
  );
}
