import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatRupees } from "@/lib/format";
import type { Order } from "@/lib/types";
import { SiteFooter, SiteHeader } from "@/components/shop/site-header";
import { StatusBadge } from "@/components/orders/status-badge";
import { buttonClass, cardClass } from "@/components/ui";
import { getCustomer } from "@/lib/customer";
import { customerLoginEnabled } from "@/lib/features";
import { readMyOrderIds } from "@/lib/my-orders";

async function guestOrders(): Promise<Order[]> {
  const supabase = await createClient();
  const ids = await readMyOrderIds();
  const orders = await Promise.all(ids.map(async (id) => (await supabase.rpc("get_order", { p_id: id })).data as Order | null));
  return orders.filter((o): o is Order => o !== null);
}

async function MyOrders() {
  const customer = customerLoginEnabled ? await getCustomer() : null;
  if (customerLoginEnabled && !customer) {
    return (
      <div className={`${cardClass} p-10 text-center`}>
        <p className="font-display text-2xl font-semibold text-stone-900">Sign in to see your orders</p>
        <p className="mt-2 text-stone-600">Use the mobile number you booked with.</p>
        <Link href="/login?next=/orders" className={`${buttonClass} mt-6`}>Sign in</Link>
      </div>
    );
  }
  const supabase = await createClient();
  const orders = customer
    ? (((await supabase.rpc("get_my_orders")).data ?? []) as Order[])
    : await guestOrders();

  if (orders.length === 0) {
    return (
      <div className={`${cardClass} p-10 text-center`}>
        <p className="font-display text-2xl font-semibold text-stone-900">No orders yet</p>
        <p className="mt-2 text-stone-600">
          {customer ? "Your pre-bookings will show up here." : "Orders you place on this device will show up here."}
        </p>
        <Link href="/" className={`${buttonClass} mt-6`}>Browse products</Link>
      </div>
    );
  }

  return (
    <ul className={`${cardClass} divide-y divide-stone-100`}>
      {orders.map((o) => (
        <li key={o.id}>
          <Link href={`/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4 transition hover:bg-stone-50">
            <div>
              <p className="font-medium text-stone-900">Order #{o.order_number}</p>
              <p className="text-sm text-stone-500">
                {o.items.map((i) => i.product_name).join(", ")}
              </p>
              <p className="text-sm text-stone-500">
                Delivery {formatDate(o.delivery_window_start)} – {formatDate(o.delivery_window_end)}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-semibold text-stone-900">{formatRupees(o.total_paise)}</span>
              <StatusBadge status={o.status} />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function MyOrdersPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
        <h1 className="mb-6 font-display text-3xl font-semibold text-stone-900">My orders</h1>
        <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-white/70" />}>
          <MyOrders />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
