"use client";

import { roundQty } from "@/lib/cart-store";

export function QuantityStepper({
  value,
  step,
  max,
  unit,
  onChange,
}: {
  value: number;
  step: number;
  max: number;
  unit: string;
  onChange: (q: number) => void;
}) {
  const btn =
    "flex h-9 w-9 items-center justify-center rounded-lg text-lg font-medium text-stone-700 transition hover:bg-stone-100 disabled:opacity-40";
  return (
    <div className="inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white p-1">
      <button type="button" className={btn} aria-label="Less" disabled={value <= step} onClick={() => onChange(roundQty(value - step))}>
        −
      </button>
      <span className="min-w-16 text-center text-sm font-medium text-stone-900" aria-live="polite">
        {value} {unit}
      </span>
      <button type="button" className={btn} aria-label="More" disabled={value + step > max} onClick={() => onChange(roundQty(value + step))}>
        +
      </button>
    </div>
  );
}
