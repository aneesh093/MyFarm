import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatRupees } from "@/lib/format";

type Batch = {
  id: string;
  expected_harvest_date: string;
  quantity_available: number;
  quantity_booked: number;
  delivery_window_start: string;
  delivery_window_end: string;
};

type Product = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  organic_note: string | null;
  price_paise: number;
  unit: string;
  harvest_batches: Batch[];
};

async function ProductList() {
  const supabase = await createClient();
  const { data: products, error } = await supabase
    .from("products")
    .select(
      "id, name, category, description, organic_note, price_paise, unit, harvest_batches (id, expected_harvest_date, quantity_available, quantity_booked, delivery_window_start, delivery_window_end)",
    )
    .order("name")
    .returns<Product[]>();

  return (
    <>
      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-800">
          <p className="font-semibold">Could not load products from the database.</p>
          <p className="mt-1 text-sm">
            Check that Supabase is running (<code>npx supabase start</code>) and that
            .env.local has the right keys. Error: {error.message}
          </p>
        </div>
      )}

      {products && products.length === 0 && (
        <p className="text-zinc-600">No products yet. Run <code>npx supabase db reset</code> to load sample data.</p>
      )}

      <ul className="grid gap-4 sm:grid-cols-2">
        {products?.map((product) => {
          const batch = product.harvest_batches[0];
          const left = batch ? batch.quantity_available - batch.quantity_booked : 0;
          return (
            <li key={product.id} className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
              <p className="text-xs uppercase tracking-wide text-green-700">{product.category}</p>
              <h2 className="text-lg font-semibold text-zinc-900">{product.name}</h2>
              <p className="text-zinc-900">
                {formatRupees(product.price_paise)} <span className="text-zinc-500">/ {product.unit}</span>
              </p>
              {product.organic_note && (
                <p className="mt-2 text-sm text-zinc-600">{product.organic_note}</p>
              )}
              {batch ? (
                <p className="mt-3 text-sm text-zinc-700">
                  Delivery {formatDate(batch.delivery_window_start)} to {formatDate(batch.delivery_window_end)}
                  {" · "}
                  {left} {product.unit} left
                </p>
              ) : (
                <p className="mt-3 text-sm text-zinc-500">Next harvest not scheduled</p>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-green-800">MyFarm</h1>
        <p className="mt-1 text-zinc-600">
          Organic produce from our farm. Pre-book now, delivered fresh in 10 to 15 days.
        </p>
      </header>
      <Suspense fallback={<p className="text-zinc-500">Loading products…</p>}>
        <ProductList />
      </Suspense>
    </main>
  );
}
