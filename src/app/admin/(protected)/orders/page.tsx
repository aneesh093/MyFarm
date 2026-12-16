import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatRupees } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";
import { cardClass } from "@/components/ui";
import { PageHeader } from "@/components/admin/page-header";
import { PrintButton } from "@/components/admin/print-button";
import { StatusBadge } from "@/components/orders/status-badge";

type AdminOrderRow = {
  id: string;
  order_number: number;
  customer_name: string;
  customer_phone: string;
  city: string;
  pincode: string;
  delivery_window_start: string;
  delivery_window_end: string;
  status: OrderStatus;
  payment_status: "pending" | "paid" | "refunded";
  total_paise: number;
  order_items: { quantity: number; harvest_batches: { products: { id: string; name: string; unit: string } } }[];
};

const FILTERS = {
  active: { label: "To deliver", statuses: ["booked", "confirmed", "packed", "out_for_delivery"] },
  delivered: { label: "Delivered", statuses: ["delivered"] },
  cancelled: { label: "Cancelled", statuses: ["cancelled"] },
} as const;
type FilterKey = keyof typeof FILTERS;

async function Orders({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const { show } = await searchParams;
  const filter: FilterKey = show && show in FILTERS ? (show as FilterKey) : "active";

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select(
      "id, order_number, customer_name, customer_phone, city, pincode, delivery_window_start, delivery_window_end, status, payment_status, total_paise, order_items (quantity, harvest_batches (products (id, name, unit)))",
    )
    .in("status", [...FILTERS[filter].statuses])
    .order("delivery_window_start")
    .order("order_number")
    .returns<AdminOrderRow[]>();

  if (error) return <p className="text-red-700">Could not load orders: {error.message}</p>;
  const orders = data ?? [];

  // What to harvest: totals per product for orders not yet packed.
  const toHarvest = new Map<string, { name: string; unit: string; quantity: number; orders: number }>();
  if (filter === "active") {
    for (const o of orders.filter((o) => o.status === "booked" || o.status === "confirmed")) {
      for (const item of o.order_items) {
        const p = item.harvest_batches.products;
        const row = toHarvest.get(p.id) ?? { name: p.name, unit: p.unit, quantity: 0, orders: 0 };
        row.quantity += Number(item.quantity);
        row.orders += 1;
        toHarvest.set(p.id, row);
      }
    }
  }

  return (
    <>
      <nav className="mb-6 flex gap-2 print:hidden" aria-label="Order filter">
        {(Object.keys(FILTERS) as FilterKey[]).map((key) => (
          <Link
            key={key}
            href={`/admin/orders?show=${key}`}
            aria-current={key === filter ? "page" : undefined}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium ${
              key === filter ? "border-leaf-700 bg-leaf-700 text-white" : "border-stone-300 bg-white text-stone-700 hover:border-leaf-500"
            }`}
          >
            {FILTERS[key].label}
          </Link>
        ))}
      </nav>

      {toHarvest.size > 0 && (
        <section className={`${cardClass} mb-6 p-5`}>
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-stone-900">To harvest and pack</h2>
              <p className="text-sm text-stone-500">Totals for booked and confirmed orders.</p>
            </div>
            <PrintButton label="Print list" />
          </div>
          <table className="w-full text-sm">
            <thead className="text-left text-stone-500">
              <tr>
                <th className="py-1 font-medium">Product</th>
                <th className="py-1 text-right font-medium">Quantity</th>
                <th className="py-1 text-right font-medium">Orders</th>
              </tr>
            </thead>
            <tbody>
              {[...toHarvest.values()]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((r) => (
                  <tr key={r.name} className="border-t border-stone-100">
                    <td className="py-2 font-medium text-stone-900">{r.name}</td>
                    <td className="py-2 text-right">{Math.round(r.quantity * 100) / 100} {r.unit}</td>
                    <td className="py-2 text-right text-stone-500">{r.orders}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </section>
      )}

      {orders.length === 0 ? (
        <div className={`${cardClass} p-10 text-center text-stone-600`}>No orders here yet.</div>
      ) : (
        <ul className={`${cardClass} divide-y divide-stone-100`}>
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center gap-4 p-4 transition hover:bg-stone-50">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-stone-900">
                    #{o.order_number} · {o.customer_name}
                    <span className="ml-2 text-sm font-normal text-stone-500">{o.customer_phone}</span>
                  </p>
                  <p className="truncate text-sm text-stone-500">
                    {o.order_items.map((i) => `${i.harvest_batches.products.name} ${Number(i.quantity)} ${i.harvest_batches.products.unit}`).join(", ")}
                  </p>
                  <p className="text-sm text-stone-500">
                    {o.city} {o.pincode} · Deliver {formatDate(o.delivery_window_start)} – {formatDate(o.delivery_window_end)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="font-semibold text-stone-900">{formatRupees(o.total_paise)}</p>
                    <p className={`text-xs ${o.payment_status === "paid" ? "text-leaf-700" : "text-stone-500"}`}>
                      {o.payment_status === "paid" ? "Paid" : o.payment_status === "refunded" ? "Refunded" : "Pay on delivery"}
                    </p>
                  </div>
                  <StatusBadge status={o.status} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export const instant = false;

export default function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <>
      <PageHeader title="Orders" subtitle="Pre-bookings, soonest delivery first." />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-white/70" />}>
        <Orders searchParams={searchParams as Promise<{ show?: string }>} />
      </Suspense>
    </>
  );
}
