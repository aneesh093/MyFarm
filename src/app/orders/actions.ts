"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/types";
import { rememberOrder } from "@/lib/my-orders";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function placeOrder(_prev: FormState, formData: FormData): Promise<FormState> {
  let items: { batch_id: string; quantity: number }[];
  try {
    const parsed = JSON.parse(text(formData, "items"));
    items = (Array.isArray(parsed) ? parsed : []).map((i) => ({
      batch_id: String(i.batchId),
      quantity: Number(i.quantity),
    }));
  } catch {
    return { error: "Your basket couldn't be read. Please refresh the page and try again." };
  }
  if (items.length === 0) return { error: "Your basket is empty." };

  const supabase = await createClient();
  const { data: orderId, error } = await supabase.rpc("place_order", {
    p_name: text(formData, "name"),
    p_phone: text(formData, "phone"), // ignored for signed-in customers: their verified number is used
    p_address_line1: text(formData, "address_line1"),
    p_address_line2: text(formData, "address_line2"),
    p_city: text(formData, "city"),
    p_pincode: text(formData, "pincode"),
    p_notes: text(formData, "notes"),
    p_items: items,
  });

  if (error || !orderId) {
    return { error: error?.message ?? "Something went wrong placing your order. Please try again." };
  }

  await rememberOrder(orderId as string);
  redirect(`/orders/${orderId}?placed=1`);
}

export async function cancelOrder(formData: FormData) {
  const id = text(formData, "id");
  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_order", { p_id: id });
  const notice = error ? error.message : "Your order has been cancelled.";
  redirect(`/orders/${id}?notice=${encodeURIComponent(notice)}`);
}
