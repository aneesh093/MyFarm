import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/admin/actions";
import { Logo } from "@/components/logo";

// Admin pages always need a fresh login check, so don't try to make navigation instant.
export const instant = false;

async function AdminGate({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/admin/login");

  return <>{children}</>;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-stone-200/70 bg-white/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-2 px-4 py-2 sm:h-16 sm:flex-nowrap sm:py-0">
          <Logo href="/admin" suffix="Admin" />
          <nav className="order-3 -mx-2.5 flex w-full items-center gap-0.5 overflow-x-auto whitespace-nowrap text-sm font-medium sm:order-2 sm:mx-0 sm:w-auto sm:gap-1">
            <Link href="/admin/orders" className="rounded-lg px-2.5 py-2 text-stone-700 hover:bg-stone-100 sm:px-3">Orders</Link>
            <Link href="/admin" className="rounded-lg px-2.5 py-2 text-stone-700 hover:bg-stone-100 sm:px-3">Products</Link>
            <Link href="/admin/reports" className="rounded-lg px-2.5 py-2 text-stone-700 hover:bg-stone-100 sm:px-3">Reports</Link>
            <Link href="/admin/settings" className="rounded-lg px-2.5 py-2 text-stone-700 hover:bg-stone-100 sm:px-3">Delivery</Link>
            <Link href="/" className="hidden rounded-lg px-2.5 py-2 text-stone-700 hover:bg-stone-100 sm:block sm:px-3">View shop</Link>
          </nav>
          <form action={signOut} className="order-2 sm:order-3">
            <button type="submit" className="rounded-lg px-3 py-2 text-sm font-medium text-stone-500 hover:bg-stone-100 hover:text-stone-800">
              Sign out
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-white/70" />}>
          <AdminGate>{children}</AdminGate>
        </Suspense>
      </main>
    </>
  );
}
