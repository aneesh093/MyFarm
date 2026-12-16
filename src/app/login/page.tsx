import { Suspense } from "react";
import { SiteFooter, SiteHeader } from "@/components/shop/site-header";
import { CustomerLoginForm } from "@/components/account/login-form";
import { LeafMark } from "@/components/logo";
import { cardClass } from "@/components/ui";

async function LoginCard({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <CustomerLoginForm next={next && next.startsWith("/") && !next.startsWith("//") ? next : "/"} />;
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 items-start justify-center px-4 py-12">
        <div className={`${cardClass} w-full max-w-sm p-8`}>
          <LeafMark className="h-10 w-10" />
          <h1 className="mt-4 font-display text-2xl font-semibold text-stone-900">Sign in</h1>
          <p className="mb-6 mt-1 text-sm text-stone-600">
            Use your mobile number to book, track your orders and save your address.
          </p>
          <Suspense fallback={<div className="h-40" />}>
            <LoginCard searchParams={searchParams as Promise<{ next?: string }>} />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
