import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatRupees } from "@/lib/format";
import { ORDER_STATUSES, STATUS_LABELS, type Order, type OrderStatus } from "@/lib/types";
import { updateOrder } from "@/app/admin/actions";
import { buttonClass, cardClass, inputClass, labelClass, secondaryButtonClass } from "@/components/ui";
import { Notice } from "@/components/admin/form-message";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/orders/status-badge";
import { StatusTimeline } from "@/components/orders/status-timeline";

const NEXT_STEP: Partial<Record<OrderStatus, OrderStatus>> = {
  booked: "confirmed",
  confirmed: "packed",
  packed: "out_for_delivery",
  out_for_delivery: "delivered",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function AdminOrder({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string }>;
}) {
  const [{ id }, { notice }] = await Promise.all([params, searchParams]);
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_order", { p_id: id });
  const order = data as Order | null;
  if (!order) notFound();

  const next = NEXT_STEP[order.status];
  const closed = order.status === "cancelled";

  return (
    <>
      <PageHeader
        title={`Order #${order.order_number}`}
        subtitle={<StatusBadge status={order.status} />}
        back={{ href: "/admin/orders", label: "All orders" }}
      />
      <Notice text={notice} />

      <div className={`${cardClass} mb-6 p-5`}>
        <StatusTimeline status={order.status} />
        {next && (
          <form action={updateOrder} className="mt-5 flex flex-wrap items-center gap-3 border-t border-stone-100 pt-5">
            <input type="hidden" name="id" value={order.id} />
            <input type="hidden" name="status" value={next} />
            {next === "delivered" && order.payment_method === "cod" && order.payment_status === "pending" && (
              <input type="hidden" name="payment_status" value="paid" />
            )}
            <button type="submit" className={buttonClass}>
              Mark as {STATUS_LABELS[next].toLowerCase()}
              {next === "delivered" && order.payment_status === "pending" ? " and paid" : ""}
            </button>
            <span className="text-sm text-stone-500">Next step for this order</span>
          </form>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className={`${cardClass} lg:col-span-3`}>
          <ul className="divide-y divide-stone-100">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-center justify-between p-4">
                <div>
                  <p className="font-medium text-stone-900">{item.product_name}</p>
                  <p className="text-sm text-stone-500">{item.quantity} {item.unit} × {formatRupees(item.price_paise)}</p>
                </div>
                <p className="font-medium">{formatRupees(Math.round(item.quantity * item.price_paise))}</p>
              </li>
            ))}
          </ul>
          <div className="space-y-1 border-t border-stone-100 p-4 text-sm">
            <div className="flex justify-between text-stone-600"><span>Subtotal</span><span>{formatRupees(order.subtotal_paise)}</span></div>
            <div className="flex justify-between text-stone-600"><span>Delivery</span><span>{formatRupees(order.delivery_charge_paise)}</span></div>
            <div className="flex justify-between pt-1 text-base font-semibold"><span>Total to collect</span><span>{formatRupees(order.total_paise)}</span></div>
          </div>
        </section>

        <section className="space-y-4 lg:col-span-2">
          <div className={`${cardClass} p-5 text-sm`}>
            <h2 className="font-semibold text-stone-900">Customer</h2>
            <p className="mt-2 text-stone-700">
              {order.customer_name}
              <br />
              <a href={`tel:+91${order.customer_phone}`} className="font-medium text-leaf-800 underline">{order.customer_phone}</a>
              {" · "}
              <a href={`https://wa.me/91${order.customer_phone}`} className="font-medium text-leaf-800 underline" target="_blank" rel="noreferrer">WhatsApp</a>
            </p>
            <p className="mt-3 text-stone-700">
              {order.address_line1}
              {order.address_line2 && <><br />{order.address_line2}</>}
              <br />
              {order.city} {order.pincode}
            </p>
            {order.notes && <p className="mt-2 rounded-lg bg-harvest/10 p-2 text-soil">Note: {order.notes}</p>}
            <p className="mt-3 font-medium text-leaf-800">
              Deliver {formatDate(order.delivery_window_start)} – {formatDate(order.delivery_window_end)}
            </p>
          </div>

          <form action={updateOrder} className={`${cardClass} space-y-3 p-5`}>
            <h2 className="font-semibold text-stone-900">Change status or payment</h2>
            <input type="hidden" name="id" value={order.id} />
            <div>
              <label htmlFor="status" className={labelClass}>Order status</label>
              <select id="status" name="status" defaultValue={order.status} disabled={closed} className={inputClass}>
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="payment_status" className={labelClass}>Payment</label>
              <select id="payment_status" name="payment_status" defaultValue={order.payment_status} className={inputClass}>
                <option value="pending">Not paid yet</option>
                <option value="paid">Paid</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>
            <p className="text-xs text-stone-500">Cancelling returns the quantity to the harvest so others can book it.</p>
            <button type="submit" className={secondaryButtonClass}>Save</button>
          </form>
        </section>
      </div>
    </>
  );
}

export const instant = false;

export default function AdminOrderPage({ params, searchParams }: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
      <AdminOrder params={params} searchParams={searchParams as Promise<{ notice?: string }>} />
    </Suspense>
  );
}
