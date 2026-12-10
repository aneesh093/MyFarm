"use client";

import { useActionState } from "react";
import { createProduct, updateProduct } from "@/app/admin/actions";
import { CATEGORIES, UNITS, type Product } from "@/lib/types";
import { buttonClass, inputClass, labelClass } from "@/components/ui";
import { FormError } from "./form-message";

export function ProductForm({ product }: { product?: Product }) {
  const [state, action, pending] = useActionState(product ? updateProduct : createProduct, {});

  return (
    <form action={action} className="space-y-4">
      {product && <input type="hidden" name="id" value={product.id} />}

      <div>
        <label htmlFor="name" className={labelClass}>Product name</label>
        <input id="name" name="name" required defaultValue={product?.name} className={inputClass} placeholder="Tomatoes" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="category" className={labelClass}>Category</label>
          <select id="category" name="category" required defaultValue={product?.category ?? "vegetables"} className={inputClass}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="price" className={labelClass}>Price (₹)</label>
          <input
            id="price"
            name="price"
            type="number"
            min="0"
            step="0.01"
            required
            defaultValue={product ? product.price_paise / 100 : undefined}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="unit" className={labelClass}>Per</label>
          <select id="unit" name="unit" required defaultValue={product?.unit ?? "kg"} className={inputClass}>
            {UNITS.map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="description" className={labelClass}>Description</label>
        <textarea id="description" name="description" rows={2} defaultValue={product?.description ?? ""} className={inputClass} />
      </div>

      <div>
        <label htmlFor="organic_note" className={labelClass}>How it&apos;s grown (organic note)</label>
        <textarea
          id="organic_note"
          name="organic_note"
          rows={2}
          defaultValue={product?.organic_note ?? ""}
          className={inputClass}
          placeholder="Grown with cow dung compost, no chemical sprays."
        />
      </div>

      <div>
        <label htmlFor="image" className={labelClass}>
          {product?.image_url ? "Replace photo" : "Photo"} <span className="font-normal text-zinc-500">(JPG, PNG or WebP, up to 5 MB)</span>
        </label>
        <input id="image" name="image" type="file" accept="image/jpeg,image/png,image/webp" className="mt-1 block text-sm" />
      </div>

      <label className="flex items-center gap-2 text-sm text-zinc-700">
        <input type="checkbox" name="is_active" defaultChecked={product?.is_active ?? true} className="h-4 w-4" />
        Show to customers
      </label>

      <FormError error={state.error} />
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Saving…" : product ? "Save changes" : "Add product"}
      </button>
    </form>
  );
}
