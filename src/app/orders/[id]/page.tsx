import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatRupees } from "@/lib/format";
import { bookableBatches, type Order, type ProductWithBatches } from "@/lib/types";
import type { CartItem } from "@/lib/cart-store";
import { SiteFooter, SiteHeader } from "@/components/shop/site-header";
import { StatusBadge } from "@/components/orders/status-badge";
import { StatusTimeline } from "@/components/orders/status-timeline";
import { ClearCart } from "@/components/cart/clear-cart";
import { BookAgain } from "@/components/orders/book-again";
import { Notice } from "@/components/admin/form-message";
import { cancelOrder } from "../actions";
import { cardClass, dangerButtonClass } from "@/components/ui";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function OrderDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ placed?: string; notice?: string }>;
}) {
  const [{ id }, { placed, notice }] = await Promise.all([params, searchParams]);
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  const { data } = await supabase.rpc("get_order", { p_id: id });
  const order = data as Order | null;
  if (!order) notFound();

  const canCancel = order.status === "booked" || order.status === "confirmed";

  // For "Book again": find the next open harvest of each product in this order.
  const productIds = [...new Set(order.items.map((i) => i.product_id))];
  const { data: products } = await supabase
    .from("products")
    .select("*, harvest_batches (*)")
    .in("id", productIds)
    .eq("is_active", true);
  const again: CartItem[] = [];
  const unavailable: string[] = [];
  for (const item of order.items) {
    const product = (products as ProductWithBatches[] | null)?.find((p) => p.id === item.product_id);
    const batch = product ? bookableBatches(product.harvest_batches)[0] : undefined;
    if (!product || !batch) {
      unavailable.push(item.product_name);
      continue;
    }
    const left = batch.quantity_available - batch.quantity_booked;
    again.push({
      batchId: batch.id,
      productId: product.id,
      name: product.name,
      unit: product.unit,
      pricePaise: product.price_paise,
      imageUrl: product.image_url,
      deliveryStart: batch.delivery_window_start,
      deliveryEnd: batch.delivery_window_end,
      quantity: Math.min(item.quantity, left),
      maxQuantity: left,
    });
  }

  return (
    <>
      {placed && <ClearCart />}
      {placed && (
        <div className="mb-6 rounded-3xl bg-leaf-800 p-6 text-cream sm:p-8">
          <p className="font-display text-3xl font-semibold">Thank you, {order.customer_name.split(" ")[0]}!</p>
          <p className="mt-2 text-leaf-100">
            Your pre-booking is confirmed. We&apos;ll harvest your produce and deliver it between{" "}
            {formatDate(order.delivery_window_start)} and {formatDate(order.delivery_window_end)}. Bookmark this
            page to check on your order.
          </p>
        </div>
      )}
      <Notice text={notice} />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold text-stone-900">Order #{order.order_number}</h1>
          <p className="text-stone-500">
            Placed on {new Date(order.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
          </p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className={`${cardClass} mb-6 p-5`}>
        <StatusTimeline status={order.status} />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className={`${cardClass} lg:col-span-3`}>
          <ul className="divide-y divide-stone-100">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 p-4">
                <div>
                  <Link href={`/products/${item.product_id}`} className="font-medium text-stone-900 hover:text-leaf-800">
                    {item.product_name}
                  </Link>
                  <p className="text-sm text-stone-500">
                    {item.quantity} {item.unit} × {formatRupees(item.price_paise)}
                  </p>
                </div>
                <p className="font-medium text-stone-900">{formatRupees(Math.round(item.quantity * item.price_paise))}</p>
              </li>
            ))}
          </ul>
          <div className="space-y-1 border-t border-stone-100 p-4 text-sm">
            <div className="flex justify-between text-stone-600"><span>Subtotal</span><span>{formatRupees(order.subtotal_paise)}</span></div>
            <div className="flex justify-between text-stone-600">
              <span>Delivery</span>
              <span>{order.delivery_charge_paise ? formatRupees(order.delivery_charge_paise) : "Free"}</span>
            </div>
            <div className="flex justify-between pt-1 text-base font-semibold text-stone-900"><span>Total</span><span>{formatRupees(order.total_paise)}</span></div>
          </div>
        </section>

        <section className="space-y-4 lg:col-span-2">
          <div className={`${cardClass} p-5 text-sm`}>
            <h2 className="font-semibold text-stone-900">Delivery</h2>
            <p className="mt-2 font-medium text-leaf-800">
              {formatDate(order.delivery_window_start)} – {formatDate(order.delivery_window_end)}
            </p>
            <p className="mt-2 text-stone-700">
              {order.customer_name}
              <br />
              {order.address_line1}
              {order.address_line2 && <><br />{order.address_line2}</>}
              <br />
              {order.city} {order.pincode}
              <br />
              {order.customer_phone}
            </p>
            {order.notes && <p className="mt-2 text-stone-500">Note: {order.notes}</p>}
          </div>
          <div className={`${cardClass} p-5 text-sm`}>
            <h2 className="font-semibold text-stone-900">Payment</h2>
            <p className="mt-2 text-stone-700">
              {order.payment_method === "cod" ? "Pay on delivery (cash or UPI)" : "Paid online"}
              {" · "}
              {order.payment_status === "paid" ? "Paid" : order.payment_status === "refunded" ? "Refunded" : "Not paid yet"}
            </p>
          </div>
          {!placed && <BookAgain items={again} unavailable={[...new Set(unavailable)]} />}
          {canCancel && (
            <form action={cancelOrder} className={`${cardClass} p-5 text-sm`}>
              <input type="hidden" name="id" value={order.id} />
              <h2 className="font-semibold text-stone-900">Change of plans?</h2>
              <p className="mb-3 mt-1 text-stone-500">You can cancel until we pack your order.</p>
              <button type="submit" className={dangerButtonClass}>Cancel order</button>
            </form>
          )}
        </section>
      </div>
    </>
  );
}

export default function OrderPage({ params, searchParams }: PageProps<"/orders/[id]">) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
          <OrderDetail params={params} searchParams={searchParams as Promise<{ placed?: string; notice?: string }>} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
