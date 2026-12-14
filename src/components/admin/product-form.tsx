"use client";

import Link from "next/link";
import { useActionState } from "react";
import { createProduct, updateProduct } from "@/app/admin/actions";
import { CATEGORIES, UNITS, type Product } from "@/lib/types";
import { buttonClass, cardClass, fileInputClass, hintClass, inputClass, labelClass, secondaryButtonClass } from "@/components/ui";
import { FormError } from "./form-message";

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 border-b border-stone-100 p-6 last:border-0 md:grid-cols-3 md:gap-8">
      <div>
        <h2 className="font-semibold text-stone-900">{title}</h2>
        <p className="mt-1 text-sm text-stone-500">{description}</p>
      </div>
      <div className="space-y-4 md:col-span-2">{children}</div>
    </section>
  );
}

export function ProductForm({ product, cancelHref = "/admin" }: { product?: Product; cancelHref?: string }) {
  const [state, action, pending] = useActionState(product ? updateProduct : createProduct, {});

  return (
    <form action={action} className={cardClass}>
      {product && <input type="hidden" name="id" value={product.id} />}

      <Section title="Basics" description="What customers see first.">
        <div>
          <label htmlFor="name" className={labelClass}>Product name</label>
          <input id="name" name="name" required defaultValue={product?.name} className={inputClass} placeholder="e.g. Tomatoes" />
        </div>
        <div>
          <label htmlFor="category" className={labelClass}>Category</label>
          <select id="category" name="category" required defaultValue={product?.category ?? "vegetables"} className={inputClass}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>
            ))}
          </select>
        </div>
      </Section>

      <Section title="Price" description="The price for one unit.">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="price" className={labelClass}>Price</label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 mt-0.5 -translate-y-1/2 text-stone-500">₹</span>
              <input
                id="price"
                name="price"
                type="number"
                min="0"
                step="0.01"
                required
                placeholder="0"
                defaultValue={product ? product.price_paise / 100 : undefined}
                className={`${inputClass} pl-8`}
              />
            </div>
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
      </Section>

      <Section title="Details" description="Tell customers about the produce and how you grow it.">
        <div>
          <label htmlFor="description" className={labelClass}>Description</label>
          <textarea id="description" name="description" rows={3} defaultValue={product?.description ?? ""} className={inputClass} placeholder="e.g. Ripe country tomatoes, great for curries." />
        </div>
        <div>
          <label htmlFor="organic_note" className={labelClass}>How it&apos;s grown</label>
          <textarea
            id="organic_note"
            name="organic_note"
            rows={2}
            defaultValue={product?.organic_note ?? ""}
            className={inputClass}
            placeholder="e.g. Grown with cow dung compost, no chemical sprays."
          />
        </div>
      </Section>

      <Section title="Photo & visibility" description="A clear photo helps customers choose.">
        <div>
          <label htmlFor="image" className={labelClass}>{product?.image_url ? "Replace photo" : "Photo"}</label>
          <input id="image" name="image" type="file" accept="image/jpeg,image/png,image/webp" className={fileInputClass} />
          <p className={hintClass}>JPG, PNG or WebP, up to 5 MB.</p>
        </div>
        <label className="flex items-start gap-3 rounded-xl border border-stone-200 p-4">
          <input type="checkbox" name="is_active" defaultChecked={product?.is_active ?? true} className="mt-0.5 h-4 w-4 accent-leaf-700" />
          <span>
            <span className="block text-sm font-medium text-stone-800">Show to customers</span>
            <span className="block text-xs text-stone-500">Untick to hide this product from the shop without deleting it.</span>
          </span>
        </label>
      </Section>

      <div className="flex flex-col-reverse gap-3 rounded-b-2xl bg-stone-50 px-6 py-4 sm:flex-row sm:items-center sm:justify-end">
        <div className="sm:mr-auto"><FormError error={state.error} /></div>
        <Link href={cancelHref} className={secondaryButtonClass}>Cancel</Link>
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? "Saving…" : product ? "Save changes" : "Add product"}
        </button>
      </div>
    </form>
  );
}
