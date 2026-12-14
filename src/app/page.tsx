import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { CATEGORIES, type ProductWithBatches } from "@/lib/types";
import { SiteFooter, SiteHeader } from "@/components/shop/site-header";
import { Hero } from "@/components/shop/hero";
import { ProductCard } from "@/components/shop/product-card";

async function ProductList({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams;
  const active = (CATEGORIES as readonly string[]).includes(category ?? "") ? category : undefined;

  const supabase = await createClient();
  let query = supabase.from("products").select("*, harvest_batches (*)").eq("is_active", true).order("name");
  if (active) query = query.eq("category", active);
  const { data: products, error } = await query.returns<ProductWithBatches[]>();

  return (
    <>
      <nav className="mb-6 flex flex-wrap gap-2 text-sm" aria-label="Categories">
        <CategoryLink href="/" label="All" selected={!active} />
        {CATEGORIES.map((c) => (
          <CategoryLink key={c} href={`/?category=${c}`} label={c[0].toUpperCase() + c.slice(1)} selected={active === c} />
        ))}
      </nav>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-800">
          <p className="font-semibold">Could not load products from the database.</p>
          <p className="mt-1 text-sm">
            Check that Supabase is running (<code>npm run db:start</code>) and that .env.local has the right
            keys. Error: {error.message}
          </p>
        </div>
      )}

      {products && products.length === 0 && (
        <p className="rounded-2xl border border-dashed border-stone-300 p-8 text-center text-stone-600">
          Nothing in this category yet. Check back after the next harvest.
        </p>
      )}

      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {products?.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
    </>
  );
}

function CategoryLink({ href, label, selected }: { href: string; label: string; selected: boolean }) {
  return (
    <Link
      href={href}
      aria-current={selected ? "page" : undefined}
      className={`rounded-full border px-4 py-1.5 font-medium transition ${
        selected
          ? "border-leaf-700 bg-leaf-700 text-white shadow-sm"
          : "border-stone-300 bg-white text-stone-700 hover:border-leaf-500 hover:text-leaf-800"
      }`}
    >
      {label}
    </Link>
  );
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">
        <Hero />
        <h2 className="mb-4 mt-10 font-display text-2xl font-semibold text-stone-900">Open for pre-booking</h2>
        <Suspense fallback={<ProductGridSkeleton />}>
          <ProductList searchParams={searchParams as Promise<{ category?: string }>} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}

function ProductGridSkeleton() {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading products">
      {[0, 1, 2].map((i) => (
        <li key={i} className="h-80 animate-pulse rounded-2xl bg-white/70" />
      ))}
    </ul>
  );
}
