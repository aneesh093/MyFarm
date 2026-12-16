import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { formatRupees } from "@/lib/format";
import { PageHeader } from "@/components/admin/page-header";
import { cardClass } from "@/components/ui";

type ReportRow = {
  created_at: string;
  status: string;
  payment_status: "pending" | "paid" | "refunded";
  total_paise: number;
  order_items: { quantity: number; price_paise: number; harvest_batches: { products: { id: string; name: string; unit: string } } }[];
};

const WEEKS = 8;
const DAY = 24 * 60 * 60 * 1000;
const IST_OFFSET = 5.5 * 60 * 60 * 1000;

// Monday (India time) of the week a moment falls in, as yyyy-mm-dd.
function weekStart(ms: number): string {
  const ist = new Date(ms + IST_OFFSET);
  const daysSinceMonday = (ist.getUTCDay() + 6) % 7;
  return new Date(ist.getTime() - daysSinceMonday * DAY).toISOString().slice(0, 10);
}

// Server-side only: called after the request has started (see createClient).
function nowMs(): number {
  return Date.now();
}

function weekLabel(iso: string): string {
  const start = new Date(`${iso}T00:00:00Z`);
  const end = new Date(start.getTime() + 6 * DAY);
  const fmt = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
  return `${fmt(start)} – ${fmt(end)}`;
}

async function Reports() {
  const supabase = await createClient();
  const thisWeek = weekStart(nowMs());
  const firstWeek = new Date(new Date(`${thisWeek}T00:00:00Z`).getTime() - (WEEKS - 1) * 7 * DAY);
  const since = new Date(firstWeek.getTime() - IST_OFFSET).toISOString();

  const { data, error } = await supabase
    .from("orders")
    .select("created_at, status, payment_status, total_paise, order_items (quantity, price_paise, harvest_batches (products (id, name, unit)))")
    .gte("created_at", since)
    .returns<ReportRow[]>();
  if (error) return <p className="text-red-700">Could not load reports: {error.message}</p>;

  const orders = (data ?? []).filter((o) => o.status !== "cancelled");
  const cancelled = (data ?? []).length - orders.length;

  const weeks = Array.from({ length: WEEKS }, (_, i) => {
    const start = new Date(firstWeek.getTime() + (WEEKS - 1 - i) * 7 * DAY).toISOString().slice(0, 10);
    return { start, bookings: 0, value: 0, collected: 0 };
  });
  const products = new Map<string, { name: string; unit: string; quantity: number; value: number; orders: number }>();

  for (const o of orders) {
    const week = weeks.find((w) => w.start === weekStart(new Date(o.created_at).getTime()));
    if (week) {
      week.bookings += 1;
      week.value += o.total_paise;
      if (o.payment_status === "paid") week.collected += o.total_paise;
    }
    for (const item of o.order_items) {
      const p = item.harvest_batches.products;
      const row = products.get(p.id) ?? { name: p.name, unit: p.unit, quantity: 0, value: 0, orders: 0 };
      row.quantity += Number(item.quantity);
      row.value += Math.round(Number(item.quantity) * item.price_paise);
      row.orders += 1;
      products.set(p.id, row);
    }
  }

  const totals = weeks.reduce(
    (t, w) => ({ bookings: t.bookings + w.bookings, value: t.value + w.value, collected: t.collected + w.collected }),
    { bookings: 0, value: 0, collected: 0 },
  );
  const top = [...products.values()].sort((a, b) => b.value - a.value);
  const maxValue = Math.max(1, ...weeks.map((w) => w.value));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Bookings" value={String(totals.bookings)} />
        <Stat label="Booked value" value={formatRupees(totals.value)} />
        <Stat label="Payments received" value={formatRupees(totals.collected)} />
      </div>
      <p className="text-sm text-stone-500">
        Last {WEEKS} weeks, by the day the order was placed. Cancelled orders are left out
        {cancelled > 0 ? ` (${cancelled} cancelled)` : ""}.
      </p>

      <section className={`${cardClass} overflow-hidden`}>
        <h2 className="border-b border-stone-100 px-5 py-4 font-semibold text-stone-900">Week by week</h2>
        <table className="w-full text-sm">
          <thead className="text-left text-stone-500">
            <tr>
              <th className="px-5 py-2 font-medium">Week</th>
              <th className="px-3 py-2 text-right font-medium">Orders</th>
              <th className="px-3 py-2 text-right font-medium sm:text-left">Booked</th>
              <th className="hidden px-5 py-2 text-right font-medium sm:table-cell">Received</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {weeks.map((w) => (
              <tr key={w.start}>
                <td className="whitespace-nowrap px-5 py-2.5 text-stone-700">
                  {weekLabel(w.start)}
                  {w.start === thisWeek && <span className="block text-xs text-leaf-700 sm:ml-2 sm:inline">this week</span>}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-stone-900">{w.bookings}</td>
                <td className="px-3 py-2.5 sm:w-1/3">
                  <div className="flex items-center justify-end gap-2 sm:justify-start">
                    {w.value > 0 && <div className="hidden h-2 rounded-full bg-leaf-600 sm:block" style={{ width: `${(w.value / maxValue) * 100}%`, minWidth: 4 }} />}
                    <span className="whitespace-nowrap tabular-nums text-stone-900">{formatRupees(w.value)}</span>
                  </div>
                </td>
                <td className="hidden px-5 py-2.5 text-right tabular-nums text-stone-700 sm:table-cell">{formatRupees(w.collected)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className={`${cardClass} overflow-hidden`}>
        <h2 className="border-b border-stone-100 px-5 py-4 font-semibold text-stone-900">Top products</h2>
        {top.length === 0 ? (
          <p className="px-5 py-6 text-sm text-stone-500">No bookings in these weeks yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-stone-500">
              <tr>
                <th className="px-5 py-2 font-medium">Product</th>
                <th className="px-3 py-2 text-right font-medium">Quantity</th>
                <th className="px-3 py-2 text-right font-medium">Orders</th>
                <th className="px-5 py-2 text-right font-medium">Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {top.map((p) => (
                <tr key={p.name}>
                  <td className="px-5 py-2.5 text-stone-900">{p.name}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-stone-700">
                    {Math.round(p.quantity * 100) / 100} {p.unit}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-stone-700">{p.orders}</td>
                  <td className="px-5 py-2.5 text-right tabular-nums text-stone-900">{formatRupees(p.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className={`${cardClass} p-5`}>
      <p className="text-sm text-stone-500">{label}</p>
      <p className="mt-1 font-display text-3xl font-semibold text-stone-900">{value}</p>
    </div>
  );
}

export const instant = false;

export default function ReportsPage() {
  return (
    <>
      <PageHeader title="Reports" subtitle="How bookings are going." />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-white/70" />}>
        <Reports />
      </Suspense>
    </>
  );
}
