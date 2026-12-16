"use client";

import { useActionState } from "react";
import { updateSettings } from "@/app/admin/actions";
import { buttonClass, cardClass, hintClass, inputClass, labelClass } from "@/components/ui";
import { FormError, Notice } from "./form-message";

export function SettingsForm({
  pincodes,
  deliveryChargePaise,
  minimumOrderPaise,
}: {
  pincodes: string[];
  deliveryChargePaise: number;
  minimumOrderPaise: number;
}) {
  const [state, action, pending] = useActionState(updateSettings, {});
  return (
    <form action={action} className={`${cardClass} space-y-5 p-6`}>
      <Notice text={state.message} />
      <div>
        <label htmlFor="pincodes" className={labelClass}>PIN codes you deliver to</label>
        <textarea id="pincodes" name="pincodes" rows={3} defaultValue={pincodes.join(", ")} className={inputClass} placeholder="682001, 682002, 682016" />
        <p className={hintClass}>Separate with commas. Leave empty to accept every PIN code.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="delivery_charge" className={labelClass}>Delivery charge (₹)</label>
          <input id="delivery_charge" name="delivery_charge" type="number" min="0" step="1" defaultValue={deliveryChargePaise / 100} className={inputClass} />
          <p className={hintClass}>Added to every order. 0 for free delivery.</p>
        </div>
        <div>
          <label htmlFor="minimum_order" className={labelClass}>Minimum order (₹)</label>
          <input id="minimum_order" name="minimum_order" type="number" min="0" step="1" defaultValue={minimumOrderPaise / 100} className={inputClass} />
          <p className={hintClass}>0 for no minimum.</p>
        </div>
      </div>
      <FormError error={state.error} />
      <button type="submit" disabled={pending} className={buttonClass}>{pending ? "Saving…" : "Save settings"}</button>
    </form>
  );
}
