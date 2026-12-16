"use client";

import Link from "next/link";
import { useActionState } from "react";
import { placeOrder } from "@/app/orders/actions";
import { cart, cartSubtotal, quantityStep, useCart } from "@/lib/cart-store";
import { formatDate, formatRupees } from "@/lib/format";
import { buttonClass, cardClass, hintClass, inputClass, labelClass } from "@/components/ui";
import { FormError } from "@/components/admin/form-message";
import { QuantityStepper } from "./quantity-stepper";
import type { Customer, SavedAddress } from "@/lib/customer";

export type DeliverySettings = { deliveryChargePaise: number; minimumOrderPaise: number; pincodes: string[] };

export function CartView({
  settings,
  loginEnabled,
  customer,
  savedAddress,
}: {
  settings: DeliverySettings;
  loginEnabled: boolean;
  customer: Customer | null;
  savedAddress: SavedAddress | null;
}) {
  const items = useCart();
  const [state, action, pending] = useActionState(placeOrder, {});

  if (items.length === 0) {
    return (
      <div className={`${cardClass} p-10 text-center`}>
        <p className="font-display text-2xl font-semibold text-stone-900">Your basket is empty</p>
        <p className="mt-2 text-stone-600">Pick something fresh from our next harvest.</p>
        <Link href="/" className={`${buttonClass} mt-6`}>Browse products</Link>
      </div>
    );
  }

  const subtotal = cartSubtotal(items);
  const total = subtotal + settings.deliveryChargePaise;
  const belowMinimum = subtotal < settings.minimumOrderPaise;
  const windowStart = items.map((i) => i.deliveryStart).sort().at(-1)!;
  const windowEnd = items.map((i) => i.deliveryEnd).sort().at(-1)!;
  const mixedWindows = new Set(items.map((i) => i.deliveryStart + i.deliveryEnd)).size > 1;

  return (
    <div className="grid gap-8 lg:grid-cols-5">
      <section className="lg:col-span-3">
        <ul className={`${cardClass} divide-y divide-stone-100`}>
          {items.map((item) => (
            <li key={item.batchId} className="flex gap-4 p-4">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-leaf-50">
                {item.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.imageUrl} alt="" className="h-full w-full object-cover" />
                )}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link href={`/products/${item.productId}`} className="font-medium text-stone-900 hover:text-leaf-800">
                      {item.name}
                    </Link>
                    <p className="text-sm text-stone-500">
                      {formatRupees(item.pricePaise)} / {item.unit} · Delivery {formatDate(item.deliveryStart)} – {formatDate(item.deliveryEnd)}
                    </p>
                  </div>
                  <p className="shrink-0 font-semibold text-stone-900">
                    {formatRupees(Math.round(item.quantity * item.pricePaise))}
                  </p>
                </div>
                <div className="flex items-center justify-between">
                  <QuantityStepper
                    value={item.quantity}
                    step={quantityStep(item.unit)}
                    max={item.maxQuantity}
                    unit={item.unit}
                    onChange={(q) => cart.setQuantity(item.batchId, q)}
                  />
                  <button type="button" onClick={() => cart.remove(item.batchId)} className="text-sm text-stone-500 hover:text-red-700">
                    Remove
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <div className={`${cardClass} mt-4 space-y-2 p-5 text-sm`}>
          <div className="flex justify-between text-stone-600">
            <span>Subtotal</span>
            <span>{formatRupees(subtotal)}</span>
          </div>
          <div className="flex justify-between text-stone-600">
            <span>Delivery</span>
            <span>{settings.deliveryChargePaise ? formatRupees(settings.deliveryChargePaise) : "Free"}</span>
          </div>
          <div className="flex justify-between border-t border-stone-100 pt-2 text-base font-semibold text-stone-900">
            <span>Total</span>
            <span>{formatRupees(total)}</span>
          </div>
          <p className="rounded-xl bg-leaf-50 p-3 text-leaf-800">
            Delivered together between <strong>{formatDate(windowStart)}</strong> and <strong>{formatDate(windowEnd)}</strong>.
            {mixedWindows && " Items from earlier harvests wait for the last one so everything comes in one trip."}
          </p>
          {belowMinimum && (
            <p className="rounded-xl bg-harvest/15 p-3 text-soil">
              The minimum order is {formatRupees(settings.minimumOrderPaise)}. Add {formatRupees(settings.minimumOrderPaise - subtotal)} more to book.
            </p>
          )}
        </div>
      </section>

      <section className="lg:col-span-2">
        {loginEnabled && !customer ? (
          <div className={`${cardClass} space-y-4 p-6 text-center`}>
            <h2 className="font-display text-xl font-semibold text-stone-900">Sign in to book</h2>
            <p className="text-sm text-stone-600">
              Verify your mobile number with a one-time code. Your basket stays as it is.
            </p>
            <Link href="/login?next=/cart" className={`${buttonClass} w-full`}>Sign in with mobile number</Link>
          </div>
        ) : (
        <form action={action} className={`${cardClass} space-y-4 p-5`}>
          <h2 className="font-display text-xl font-semibold text-stone-900">Delivery details</h2>
          <input type="hidden" name="items" value={JSON.stringify(items.map((i) => ({ batchId: i.batchId, quantity: i.quantity })))} />
          <div>
            <label htmlFor="name" className={labelClass}>Full name</label>
            <input id="name" name="name" required autoComplete="name" defaultValue={customer?.name ?? savedAddress?.name ?? ""} className={inputClass} />
          </div>
          <div>
            {customer ? (
              <>
                <p className={labelClass}>Mobile number</p>
                <p className="mt-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-stone-700">
                  +91 {customer.phone} <span className="text-xs text-leaf-700">✓ verified</span>
                </p>
              </>
            ) : (
              <>
                <label htmlFor="phone" className={labelClass}>Mobile number</label>
                <input id="phone" name="phone" type="tel" required inputMode="numeric" autoComplete="tel" placeholder="98765 43210" className={inputClass} />
              </>
            )}
            <p className={hintClass}>We&apos;ll call this number before delivery.</p>
          </div>
          <div>
            <label htmlFor="address_line1" className={labelClass}>House / street</label>
            <input id="address_line1" name="address_line1" required autoComplete="address-line1" defaultValue={savedAddress?.line1} className={inputClass} />
          </div>
          <div>
            <label htmlFor="address_line2" className={labelClass}>Area / landmark <span className="font-normal text-stone-400">(optional)</span></label>
            <input id="address_line2" name="address_line2" autoComplete="address-line2" defaultValue={savedAddress?.line2 ?? ""} className={inputClass} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="city" className={labelClass}>Town / city</label>
              <input id="city" name="city" required autoComplete="address-level2" defaultValue={savedAddress?.city} className={inputClass} />
            </div>
            <div>
              <label htmlFor="pincode" className={labelClass}>PIN code</label>
              <input id="pincode" name="pincode" required inputMode="numeric" maxLength={6} autoComplete="postal-code" defaultValue={savedAddress?.pincode} className={inputClass} />
            </div>
          </div>
          {settings.pincodes.length > 0 && (
            <p className={hintClass}>We currently deliver to PIN codes {settings.pincodes.join(", ")}.</p>
          )}
          <div>
            <label htmlFor="notes" className={labelClass}>Delivery note <span className="font-normal text-stone-400">(optional)</span></label>
            <textarea id="notes" name="notes" rows={2} className={inputClass} placeholder="e.g. Call when you reach the gate" />
          </div>

          <fieldset>
            <legend className={labelClass}>Payment</legend>
            <div className="mt-1.5 space-y-2">
              <label className="flex items-center gap-3 rounded-xl border border-leaf-600 bg-leaf-50/50 p-3 ring-2 ring-leaf-600/20">
                <input type="radio" name="payment" value="cod" defaultChecked className="h-4 w-4 accent-leaf-700" />
                <span>
                  <span className="block text-sm font-medium text-stone-900">Pay on delivery</span>
                  <span className="block text-xs text-stone-500">Cash or UPI when your order arrives</span>
                </span>
              </label>
              <label className="flex items-center gap-3 rounded-xl border border-stone-200 p-3 opacity-60">
                <input type="radio" name="payment" value="online" disabled className="h-4 w-4" />
                <span>
                  <span className="block text-sm font-medium text-stone-900">Pay online now</span>
                  <span className="block text-xs text-stone-500">Coming soon</span>
                </span>
              </label>
            </div>
          </fieldset>

          <FormError error={state.error} />
          <button type="submit" disabled={pending || belowMinimum} className={`${buttonClass} w-full`}>
            {pending ? "Placing your order…" : `Place order · ${formatRupees(total)}`}
          </button>
        </form>
        )}
      </section>
    </div>
  );
}
