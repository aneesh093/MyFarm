"use client";

import Link from "next/link";
import { useState } from "react";
import { cart, quantityStep, useCart } from "@/lib/cart-store";
import { formatDate, formatRupees } from "@/lib/format";
import type { HarvestBatch, Product } from "@/lib/types";
import { buttonClass } from "@/components/ui";
import { QuantityStepper } from "./quantity-stepper";

export function AddToCart({ product, batches }: { product: Product; batches: HarvestBatch[] }) {
  const items = useCart();
  const step = quantityStep(product.unit);
  const [batchId, setBatchId] = useState(batches[0]?.id);
  const [qty, setQty] = useState(step);
  const [added, setAdded] = useState(false);

  const batch = batches.find((b) => b.id === batchId);
  if (!batch) return null;

  const inCart = items.find((i) => i.batchId === batch.id)?.quantity ?? 0;
  const left = batch.quantity_available - batch.quantity_booked;
  const canAdd = left - inCart;

  function add() {
    if (!batch) return;
    cart.add({
      batchId: batch.id,
      productId: product.id,
      name: product.name,
      unit: product.unit,
      pricePaise: product.price_paise,
      imageUrl: product.image_url,
      deliveryStart: batch.delivery_window_start,
      deliveryEnd: batch.delivery_window_end,
      quantity: Math.min(qty, canAdd),
      maxQuantity: left,
    });
    setAdded(true);
  }

  return (
    <div className="mt-6 space-y-4">
      <fieldset>
        <legend className="mb-2 font-display text-xl font-semibold text-stone-900">Choose a harvest</legend>
        <div className="space-y-2">
          {batches.map((b) => {
            const bLeft = b.quantity_available - b.quantity_booked;
            const selected = b.id === batchId;
            return (
              <label
                key={b.id}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border bg-white p-4 shadow-sm transition ${
                  selected ? "border-leaf-600 ring-2 ring-leaf-600/20" : "border-stone-200 hover:border-stone-300"
                }`}
              >
                <span className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="batch"
                    value={b.id}
                    checked={selected}
                    onChange={() => {
                      setBatchId(b.id);
                      setAdded(false);
                    }}
                    className="h-4 w-4 accent-leaf-700"
                  />
                  <span>
                    <span className="block font-medium text-stone-900">
                      Delivery {formatDate(b.delivery_window_start)} – {formatDate(b.delivery_window_end)}
                    </span>
                    <span className="block text-sm text-stone-500">Harvested on {formatDate(b.expected_harvest_date)}</span>
                  </span>
                </span>
                <span className="rounded-full bg-leaf-50 px-3 py-1 text-sm font-medium text-leaf-800">
                  {bLeft} {product.unit} left
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {canAdd < step ? (
        <p className="rounded-2xl bg-stone-100 p-4 text-sm text-stone-600">
          You already have all that&apos;s left of this harvest in your basket.{" "}
          <Link href="/cart" className="font-medium text-leaf-800 underline">View basket</Link>
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <QuantityStepper
            value={Math.min(qty, canAdd)}
            step={step}
            max={canAdd}
            unit={product.unit}
            onChange={(q) => {
              setQty(q);
              setAdded(false);
            }}
          />
          <button type="button" onClick={add} className={buttonClass}>
            Pre-book · {formatRupees(Math.round(Math.min(qty, canAdd) * product.price_paise))}
          </button>
        </div>
      )}

      {added && (
        <p role="status" className="flex items-center justify-between rounded-2xl border border-leaf-200 bg-leaf-50 p-4 text-sm text-leaf-800">
          <span>Added to your basket{inCart ? ` (${inCart} ${product.unit} in total)` : ""}.</span>
          <Link href="/cart" className="font-semibold underline">Go to basket</Link>
        </p>
      )}
    </div>
  );
}
