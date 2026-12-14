import Link from "next/link";
import { formatDate, formatRupees } from "@/lib/format";
import { bookableBatches, type ProductWithBatches } from "@/lib/types";
import { ProductImage } from "./product-image";

export function ProductCard({ product }: { product: ProductWithBatches }) {
  const next = bookableBatches(product.harvest_batches)[0];
  const left = next ? next.quantity_available - next.quantity_booked : 0;

  return (
    <Link
      href={`/products/${product.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div className="relative">
        <ProductImage product={product} className="aspect-[4/3] w-full transition duration-300 group-hover:scale-[1.03]" />
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium capitalize text-leaf-800 shadow-sm">
          {product.category}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-stone-900">{product.name}</h2>
          <p className="shrink-0 text-right">
            <span className="text-lg font-semibold text-leaf-800">{formatRupees(product.price_paise)}</span>
            <span className="block text-xs text-stone-500">per {product.unit}</span>
          </p>
        </div>
        {product.organic_note && (
          <p className="mt-2 line-clamp-2 text-sm text-stone-600">{product.organic_note}</p>
        )}
        <div className="mt-auto pt-4">
          {next ? (
            <p className="flex items-center justify-between rounded-xl bg-leaf-50 px-3 py-2 text-sm text-leaf-800">
              <span>
                Delivery {formatDate(next.delivery_window_start)} – {formatDate(next.delivery_window_end)}
              </span>
              <span className="text-xs text-leaf-700">{left} {product.unit} left</span>
            </p>
          ) : (
            <p className="rounded-xl bg-stone-100 px-3 py-2 text-sm text-stone-500">Next harvest coming soon</p>
          )}
        </div>
      </div>
    </Link>
  );
}
