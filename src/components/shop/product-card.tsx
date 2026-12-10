import Link from "next/link";
import { formatDate, formatRupees } from "@/lib/format";
import { bookableBatches, type ProductWithBatches } from "@/lib/types";

export function ProductCard({ product }: { product: ProductWithBatches }) {
  const next = bookableBatches(product.harvest_batches)[0];
  return (
    <Link
      href={`/products/${product.id}`}
      className="block overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm transition hover:shadow-md"
    >
      {product.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={product.image_url} alt={product.name} className="h-40 w-full object-cover" />
      ) : (
        <div className="flex h-40 items-center justify-center bg-green-50 text-4xl" aria-hidden>🌱</div>
      )}
      <div className="p-4">
        <p className="text-xs uppercase tracking-wide text-green-700">{product.category}</p>
        <h2 className="text-lg font-semibold text-zinc-900">{product.name}</h2>
        <p className="text-zinc-900">
          {formatRupees(product.price_paise)} <span className="text-zinc-500">/ {product.unit}</span>
        </p>
        {next ? (
          <p className="mt-2 text-sm text-zinc-700">
            Delivery {formatDate(next.delivery_window_start)} to {formatDate(next.delivery_window_end)}
          </p>
        ) : (
          <p className="mt-2 text-sm text-zinc-500">Next harvest coming soon</p>
        )}
      </div>
    </Link>
  );
}
