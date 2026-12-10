import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";
import type { ProductWithBatches } from "@/lib/types";
import { ProductForm } from "@/components/admin/product-form";
import { BatchForm } from "@/components/admin/batch-form";
import { Notice } from "@/components/admin/form-message";
import { deleteBatch, deleteProduct } from "@/app/admin/actions";
import { dangerButtonClass } from "@/components/ui";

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
      <Notice text={notice} />
      <div className="mb-4 flex items-start gap-4">
        {product.image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.image_url} alt={product.name} className="h-20 w-20 rounded-lg object-cover" />
        )}
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">{product.name}</h1>
          <Link href={`/products/${product.id}`} className="text-sm text-green-800 hover:underline">
            View as customer
          </Link>
        </div>
      </div>

      <section className="mb-8 rounded-xl border border-zinc-200 bg-white p-4">
        <ProductForm product={product} />
      </section>

      <section className="mb-8">
        <h2 className="mb-1 text-lg font-semibold text-zinc-900">Harvest batches</h2>
        <p className="mb-4 text-sm text-zinc-600">
          Each batch is one harvest customers can pre-book from, with its quantity and delivery window.
        </p>

        <div className="space-y-4">
          {product.harvest_batches.map((batch) => (
            <div key={batch.id} className="rounded-xl border border-zinc-200 bg-white p-4">
              <div className="mb-3 flex items-center justify-between text-sm">
                <span className="text-zinc-700">
                  Harvest {formatDate(batch.expected_harvest_date)} · {batch.quantity_booked} of{" "}
                  {batch.quantity_available} {product.unit} booked
                </span>
                <form action={deleteBatch}>
                  <input type="hidden" name="product_id" value={product.id} />
                  <input type="hidden" name="batch_id" value={batch.id} />
                  <button type="submit" className={dangerButtonClass}>Delete</button>
                </form>
              </div>
              <BatchForm productId={product.id} unit={product.unit} batch={batch} />
            </div>
          ))}

          <div className="rounded-xl border border-dashed border-green-400 bg-green-50/40 p-4">
            <h3 className="mb-3 font-medium text-zinc-900">Add a harvest batch</h3>
            <BatchForm productId={product.id} unit={product.unit} />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-red-200 bg-white p-4">
        <h2 className="font-semibold text-zinc-900">Delete product</h2>
        <p className="mb-3 text-sm text-zinc-600">This removes the product and all its harvest batches.</p>
        <form action={deleteProduct}>
          <input type="hidden" name="id" value={product.id} />
          <button type="submit" className={dangerButtonClass}>Delete {product.name}</button>
        </form>
      </section>
    </>
  );
}

export default function EditProductPage({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  return (
    <>
      <Link href="/admin" className="text-sm text-zinc-600 hover:text-zinc-900">← All products</Link>
      <div className="mt-2">
        <Suspense fallback={<p className="text-zinc-500">Loading product…</p>}>
          <EditProduct params={params} searchParams={searchParams as Promise<{ notice?: string }>} />
        </Suspense>
      </div>
    </>
  );
}
