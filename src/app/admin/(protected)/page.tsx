import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { formatRupees } from "@/lib/format";
import { bookableBatches, type ProductWithBatches } from "@/lib/types";
import { buttonClass, cardClass } from "@/components/ui";
import { Notice } from "@/components/admin/form-message";
import { PageHeader } from "@/components/admin/page-header";
import { ProductImage } from "@/components/shop/product-image";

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
        <div className={`${cardClass} p-10 text-center`}>
          <p className="font-medium text-stone-800">No products yet</p>
          <p className="mt-1 text-sm text-stone-500">Add your first product to start taking pre-bookings.</p>
          <Link href="/admin/products/new" className={`${buttonClass} mt-4`}>Add product</Link>
        </div>
      ) : (
        <ul className={`${cardClass} divide-y divide-stone-100`}>
          {products.map((p) => {
            const open = bookableBatches(p.harvest_batches);
            return (
              <li key={p.id}>
                <Link href={`/admin/products/${p.id}`} className="flex items-center gap-4 p-4 transition hover:bg-stone-50">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl">
                    <ProductImage product={p} className="h-14 w-14" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-stone-900">{p.name}</p>
                    <p className="text-sm capitalize text-stone-500">
                      {p.category} · {formatRupees(p.price_paise)} / {p.unit}
                    </p>
                  </div>
                  <div className="hidden flex-col items-end gap-1 text-xs sm:flex">
                    {open.length === 0 ? (
                      <span className="rounded-full bg-harvest/15 px-2.5 py-1 font-medium text-soil">No open harvest</span>
                    ) : (
                      <span className="rounded-full bg-leaf-50 px-2.5 py-1 font-medium text-leaf-800">
                        {open.length} open {open.length === 1 ? "harvest" : "harvests"}
                      </span>
                    )}
                    {!p.is_active && (
                      <span className="rounded-full bg-stone-100 px-2.5 py-1 font-medium text-stone-600">Hidden</span>
                    )}
                  </div>
                  <span className="text-stone-400" aria-hidden>›</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

// Admin pages check the login on every visit, so navigation isn't expected to be instant.
export const instant = false;

export default function AdminHome({ searchParams }: PageProps<"/admin">) {
  return (
    <>
      <PageHeader
        title="Products"
        subtitle="Everything listed in your shop."
        actions={<Link href="/admin/products/new" className={buttonClass}>+ Add product</Link>}
      />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-white/70" />}>
        <ProductTable searchParams={searchParams as Promise<{ notice?: string }>} />
      </Suspense>
    </>
  );
}
