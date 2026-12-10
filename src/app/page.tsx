import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { CATEGORIES, type ProductWithBatches } from "@/lib/types";
import { SiteHeader } from "@/components/shop/site-header";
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
        <div className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-800">
          <p className="font-semibold">Could not load products from the database.</p>
          <p className="mt-1 text-sm">
            Check that Supabase is running (<code>npm run db:start</code>) and that .env.local has the right
            keys. Error: {error.message}
          </p>
        </div>
      )}

      {products && products.length === 0 && <p className="text-zinc-600">No products here yet.</p>}

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
      className={`rounded-full border px-3 py-1 ${
        selected ? "border-green-700 bg-green-700 text-white" : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
      }`}
    >
      {label}
    </Link>
  );
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <SiteHeader />
      <Suspense fallback={<p className="text-zinc-500">Loading products…</p>}>
        <ProductList searchParams={searchParams as Promise<{ category?: string }>} />
      </Suspense>
    </main>
  );
}
