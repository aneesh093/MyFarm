import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatRupees } from "@/lib/format";
import { bookableBatches, type ProductWithBatches } from "@/lib/types";
import { SiteFooter, SiteHeader } from "@/components/shop/site-header";
import { ProductImage } from "@/components/shop/product-image";

async function ProductDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: product } = await supabase
    .from("products")
    .select("*, harvest_batches (*)")
    .eq("id", id)
    .eq("is_active", true)
    .maybeSingle<ProductWithBatches>();

  if (!product) notFound();
  const batches = bookableBatches(product.harvest_batches);

  return (
    <article className="grid gap-8 md:grid-cols-2">
      <div className="overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-sm">
        <ProductImage product={product} className="aspect-square w-full" />
      </div>

      <div>
        <span className="rounded-full bg-leaf-50 px-3 py-1 text-xs font-medium capitalize text-leaf-800">
          {product.category}
        </span>
        <h1 className="mt-3 font-display text-4xl font-semibold text-stone-900">{product.name}</h1>
        <p className="mt-3">
          <span className="text-3xl font-semibold text-leaf-800">{formatRupees(product.price_paise)}</span>
          <span className="ml-1 text-stone-500">per {product.unit}</span>
        </p>

        {product.description && <p className="mt-5 text-lg text-stone-700">{product.description}</p>}

        {product.organic_note && (
          <div className="mt-5 flex gap-3 rounded-2xl border border-leaf-100 bg-leaf-50 p-4 text-leaf-900">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-leaf-700 text-xs text-white" aria-hidden>
              ✓
            </span>
            <div>
              <p className="font-semibold">How it&apos;s grown</p>
              <p className="mt-1 text-sm">{product.organic_note}</p>
            </div>
          </div>
        )}

        <h2 className="mt-8 font-display text-xl font-semibold text-stone-900">Upcoming harvests</h2>
        {batches.length === 0 ? (
          <p className="mt-3 rounded-2xl bg-stone-100 p-4 text-stone-600">
            No harvest open for booking right now. Check back soon.
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {batches.map((b) => (
              <li key={b.id} className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
                <div>
                  <p className="font-medium text-stone-900">
                    Delivery {formatDate(b.delivery_window_start)} – {formatDate(b.delivery_window_end)}
                  </p>
                  <p className="text-sm text-stone-500">Harvested on {formatDate(b.expected_harvest_date)}</p>
                </div>
                <span className="rounded-full bg-leaf-50 px-3 py-1 text-sm font-medium text-leaf-800">
                  {b.quantity_available - b.quantity_booked} {product.unit} left
                </span>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-6 rounded-2xl border border-dashed border-harvest/60 bg-harvest/10 p-4 text-sm text-soil">
          Pre-booking opens in the next update.
        </p>
      </div>
    </article>
  );
}

export default function ProductPage({ params }: PageProps<"/products/[id]">) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">
        <Link href="/" className="mb-6 inline-flex items-center gap-1 text-sm font-medium text-stone-600 hover:text-leaf-800">
          ← All products
        </Link>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-white/70" />}>
          <ProductDetail params={params} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
