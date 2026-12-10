import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatRupees } from "@/lib/format";
import { bookableBatches, type ProductWithBatches } from "@/lib/types";
import { SiteHeader } from "@/components/shop/site-header";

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
    <article className="grid gap-6 md:grid-cols-2">
      {product.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={product.image_url} alt={product.name} className="aspect-square w-full rounded-xl object-cover" />
      ) : (
        <div className="flex aspect-square w-full items-center justify-center rounded-xl bg-green-50 text-7xl" aria-hidden>
          🌱
        </div>
      )}

      <div>
        <p className="text-xs uppercase tracking-wide text-green-700">{product.category}</p>
        <h1 className="text-3xl font-bold text-zinc-900">{product.name}</h1>
        <p className="mt-2 text-2xl text-zinc-900">
          {formatRupees(product.price_paise)} <span className="text-base text-zinc-500">/ {product.unit}</span>
        </p>

        {product.description && <p className="mt-4 text-zinc-700">{product.description}</p>}

        {product.organic_note && (
          <div className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-900">
            <p className="font-semibold">How it&apos;s grown</p>
            <p className="mt-1">{product.organic_note}</p>
          </div>
        )}

        <h2 className="mt-6 text-lg font-semibold text-zinc-900">Upcoming harvests</h2>
        {batches.length === 0 ? (
          <p className="mt-2 text-zinc-600">No harvest open for booking right now. Check back soon.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {batches.map((b) => (
              <li key={b.id} className="rounded-lg border border-zinc-200 bg-white p-3 text-sm">
                <p className="font-medium text-zinc-900">
                  Delivery {formatDate(b.delivery_window_start)} to {formatDate(b.delivery_window_end)}
                </p>
                <p className="text-zinc-600">
                  Harvest on {formatDate(b.expected_harvest_date)} · {b.quantity_available - b.quantity_booked}{" "}
                  {product.unit} left
                </p>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-6 rounded-lg bg-zinc-100 p-3 text-sm text-zinc-600">
          Pre-booking opens in the next update.
        </p>
      </div>
    </article>
  );
}

export default function ProductPage({ params }: PageProps<"/products/[id]">) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <SiteHeader />
      <Link href="/" className="mb-4 inline-block text-sm text-zinc-600 hover:text-zinc-900">← All products</Link>
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <ProductDetail params={params} />
      </Suspense>
    </main>
  );
}
