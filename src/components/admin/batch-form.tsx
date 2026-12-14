"use client";

import { useActionState } from "react";
import { saveBatch } from "@/app/admin/actions";
import type { HarvestBatch } from "@/lib/types";
import { buttonClass, inputClass, labelClass } from "@/components/ui";
import { FormError } from "./form-message";

export function BatchForm({ productId, unit, batch }: { productId: string; unit: string; batch?: HarvestBatch }) {
  const [state, action, pending] = useActionState(saveBatch, {});
  const prefix = batch ? `b-${batch.id}-` : "new-";

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="product_id" value={productId} />
      {batch && <input type="hidden" name="batch_id" value={batch.id} />}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor={`${prefix}harvest`} className={labelClass}>Harvest date</label>
          <input id={`${prefix}harvest`} name="expected_harvest_date" type="date" required defaultValue={batch?.expected_harvest_date} className={inputClass} />
        </div>
        <div>
          <label htmlFor={`${prefix}qty`} className={labelClass}>Quantity ({unit})</label>
          <input id={`${prefix}qty`} name="quantity_available" type="number" min="0.01" step="0.01" required defaultValue={batch?.quantity_available} className={inputClass} />
        </div>
        <div>
          <label htmlFor={`${prefix}start`} className={labelClass}>Delivery from</label>
          <input id={`${prefix}start`} name="delivery_window_start" type="date" required defaultValue={batch?.delivery_window_start} className={inputClass} />
        </div>
        <div>
          <label htmlFor={`${prefix}end`} className={labelClass}>Delivery to</label>
          <input id={`${prefix}end`} name="delivery_window_end" type="date" required defaultValue={batch?.delivery_window_end} className={inputClass} />
        </div>
      </div>
      <FormError error={state.error} />
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Saving…" : batch ? "Save batch" : "Add harvest batch"}
      </button>
    </form>
  );
}
