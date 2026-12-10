import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { formatRupees } from "@/lib/format";
import { bookableBatches, type ProductWithBatches } from "@/lib/types";
import { buttonClass } from "@/components/ui";
import { Notice } from "@/components/admin/form-message";

async function ProductTable({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const { notice } = await searchParams;
  const supabase = await createClient();
  const { data: products, error } = await supabase
    .from("products")
    .select("*, harvest_batches (*)")
    .order("name")
    .returns<ProductWithBatches[]>();

  if (error) return <p className="text-red-700">Could not load products: {error.message}</p>;

  return (
    <>
      <Notice text={notice} />
      {products.length === 0 ? (
        <p className="text-zinc-600">No products yet. Add your first one.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 text-zinc-600">
              <tr>
                <th className="px-4 py-2 font-medium">Product</th>
                <th className="px-4 py-2 font-medium">Price</th>
                <th className="px-4 py-2 font-medium">Open batches</th>
                <th className="px-4 py-2 font-medium">Shown</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const open = bookableBatches(p.harvest_batches);
                return (
                  <tr key={p.id} className="border-t border-zinc-100">
                    <td className="px-4 py-2">
                      <Link href={`/admin/products/${p.id}`} className="font-medium text-green-800 hover:underline">
                        {p.name}
                      </Link>
                      <span className="ml-2 text-xs text-zinc-500">{p.category}</span>
                    </td>
                    <td className="px-4 py-2">{formatRupees(p.price_paise)} / {p.unit}</td>
                    <td className="px-4 py-2">
                      {open.length === 0 ? <span className="text-amber-700">None</span> : open.length}
                    </td>
                    <td className="px-4 py-2">{p.is_active ? "Yes" : <span className="text-zinc-500">Hidden</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export default function AdminHome({ searchParams }: PageProps<"/admin">) {
  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-zinc-900">Products</h1>
        <Link href="/admin/products/new" className={buttonClass}>Add product</Link>
      </div>
      <Suspense fallback={<p className="text-zinc-500">Loading products…</p>}>
        <ProductTable searchParams={searchParams as Promise<{ notice?: string }>} />
      </Suspense>
    </>
  );
}
