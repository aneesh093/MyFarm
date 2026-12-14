import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";
import type { ProductWithBatches } from "@/lib/types";
import { ProductForm } from "@/components/admin/product-form";
import { BatchForm } from "@/components/admin/batch-form";
import { Notice } from "@/components/admin/form-message";
import { PageHeader } from "@/components/admin/page-header";
import { deleteBatch, deleteProduct } from "@/app/admin/actions";
import { cardClass, dangerButtonClass, secondaryButtonClass } from "@/components/ui";

async function EditProduct({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string }>;
}) {
  const [{ id }, { notice }] = await Promise.all([params, searchParams]);
  const supabase = await createClient();
  const { data: product } = await supabase
    .from("products")
    .select("*, harvest_batches (*)")
    .eq("id", id)
    .order("expected_harvest_date", { referencedTable: "harvest_batches" })
    .maybeSingle<ProductWithBatches>();

  if (!product) notFound();

  return (
    <>
      <PageHeader
        title={product.name}
        subtitle={product.is_active ? "Shown in the shop" : "Hidden from the shop"}
        back={{ href: "/admin", label: "All products" }}
        actions={
          <Link href={`/products/${product.id}`} className={secondaryButtonClass}>View as customer</Link>
        }
      />
      <Notice text={notice} />

      {product.image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={product.image_url} alt={product.name} className="mb-6 h-28 w-28 rounded-2xl object-cover shadow-sm" />
      )}

      <ProductForm product={product} cancelHref="/admin" />

      <section className="mt-10">
        <h2 className="font-display text-2xl font-semibold text-stone-900">Harvest batches</h2>
        <p className="mb-4 mt-1 text-stone-600">
          Each batch is one harvest customers can pre-book from, with its quantity and delivery window.
        </p>

        <div className="space-y-4">
          {product.harvest_batches.map((batch) => {
            const pct = Math.min(100, Math.round((batch.quantity_booked / batch.quantity_available) * 100));
            return (
              <div key={batch.id} className={`${cardClass} p-5`}>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-stone-900">Harvest on {formatDate(batch.expected_harvest_date)}</p>
                    <p className="text-sm text-stone-500">
                      {batch.quantity_booked} of {batch.quantity_available} {product.unit} booked
                    </p>
                    <div className="mt-2 h-1.5 w-48 overflow-hidden rounded-full bg-stone-100">
                      <div className="h-full rounded-full bg-leaf-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <form action={deleteBatch}>
                    <input type="hidden" name="product_id" value={product.id} />
                    <input type="hidden" name="batch_id" value={batch.id} />
                    <button type="submit" className={dangerButtonClass}>Delete batch</button>
                  </form>
                </div>
                <BatchForm productId={product.id} unit={product.unit} batch={batch} />
              </div>
            );
          })}

          <div className="rounded-2xl border-2 border-dashed border-leaf-200 bg-leaf-50/50 p-5">
            <h3 className="mb-4 font-semibold text-leaf-900">Add a harvest batch</h3>
            <BatchForm productId={product.id} unit={product.unit} />
          </div>
        </div>
      </section>

      <section className="mt-10 rounded-2xl border border-red-200 bg-white p-5">
        <h2 className="font-semibold text-stone-900">Delete product</h2>
        <p className="mb-4 mt-1 text-sm text-stone-600">
          This removes the product and all its harvest batches. To keep it but stop selling, untick
          &quot;Show to customers&quot; instead.
        </p>
        <form action={deleteProduct}>
          <input type="hidden" name="id" value={product.id} />
          <button type="submit" className={dangerButtonClass}>Delete {product.name}</button>
        </form>
      </section>
    </>
  );
}

// Admin pages check the login on every visit, so navigation isn't expected to be instant.
export const instant = false;

export default function EditProductPage({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
      <EditProduct params={params} searchParams={searchParams as Promise<{ notice?: string }>} />
    </Suspense>
  );
}
