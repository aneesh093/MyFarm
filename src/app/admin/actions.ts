"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CATEGORIES, type FormState } from "@/lib/types";

const IMAGE_BUCKET = "product-images";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

async function adminClient() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/admin/login?error=not-admin");
  return supabase;
}

function text(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

// ---------- Login ----------

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: text(formData, "email"),
    password: String(formData.get("password") ?? ""),
  });
  if (error) return { error: "Wrong email or password." };

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) {
    await supabase.auth.signOut();
    return { error: "This account is not a farm admin." };
  }
  redirect("/admin");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

// ---------- Products ----------

function readProduct(formData: FormData) {
  const name = text(formData, "name");
  const category = text(formData, "category");
  const price = Number(text(formData, "price"));
  const unit = text(formData, "unit");

  if (!name) return { error: "Please enter a product name." };
  if (!(CATEGORIES as readonly string[]).includes(category)) return { error: "Please choose a category." };
  if (!Number.isFinite(price) || price < 0) return { error: "Please enter a valid price in rupees." };
  if (!unit) return { error: "Please choose a unit." };

  return {
    values: {
      name,
      category,
      description: text(formData, "description") || null,
      organic_note: text(formData, "organic_note") || null,
      price_paise: Math.round(price * 100),
      unit,
      is_active: formData.get("is_active") === "on",
    },
  };
}

async function uploadImage(
  supabase: Awaited<ReturnType<typeof createClient>>,
  productId: string,
  file: FormDataEntryValue | null,
): Promise<{ url?: string; error?: string }> {
  if (!(file instanceof File) || file.size === 0) return {};
  if (file.size > MAX_IMAGE_BYTES) return { error: "Photo is too large. Please use one under 5 MB." };
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    return { error: "Photo must be a JPG, PNG or WebP image." };
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${productId}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage
    .from(IMAGE_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) return { error: `Photo upload failed: ${error.message}` };

  return { url: supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl };
}

export async function createProduct(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await adminClient();
  const parsed = readProduct(formData);
  if (parsed.error) return { error: parsed.error };

  const { data: product, error } = await supabase
    .from("products")
    .insert(parsed.values!)
    .select("id")
    .single();
  if (error) return { error: `Could not save product: ${error.message}` };

  const image = await uploadImage(supabase, product.id, formData.get("image"));
  if (image.error) {
    redirect(`/admin/products/${product.id}?notice=${encodeURIComponent("Product saved, but " + image.error)}`);
  }
  if (image.url) {
    await supabase.from("products").update({ image_url: image.url }).eq("id", product.id);
  }

  redirect(`/admin/products/${product.id}?notice=${encodeURIComponent("Product added. Now add a harvest batch.")}`);
}

export async function updateProduct(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await adminClient();
  const id = text(formData, "id");
  const parsed = readProduct(formData);
  if (parsed.error) return { error: parsed.error };

  const image = await uploadImage(supabase, id, formData.get("image"));
  if (image.error) return { error: image.error };

  const { error } = await supabase
    .from("products")
    .update({ ...parsed.values!, ...(image.url ? { image_url: image.url } : {}) })
    .eq("id", id);
  if (error) return { error: `Could not save product: ${error.message}` };

  redirect(`/admin/products/${id}?notice=${encodeURIComponent("Product saved.")}`);
}

export async function deleteProduct(formData: FormData) {
  const supabase = await adminClient();
  const id = text(formData, "id");
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) {
    // Products that already have orders can't be deleted; hide them instead.
    redirect(`/admin/products/${id}?notice=${encodeURIComponent("This product can't be deleted. Untick 'Show to customers' to hide it instead.")}`);
  }
  redirect(`/admin?notice=${encodeURIComponent("Product deleted.")}`);
}

// ---------- Harvest batches ----------

function readBatch(formData: FormData) {
  const harvest = text(formData, "expected_harvest_date");
  const start = text(formData, "delivery_window_start");
  const end = text(formData, "delivery_window_end");
  const quantity = Number(text(formData, "quantity_available"));

  if (!harvest || !start || !end) return { error: "Please fill in all the dates." };
  if (start < harvest) return { error: "Delivery can't start before the harvest date." };
  if (end < start) return { error: "Delivery window end must be on or after its start." };
  if (!Number.isFinite(quantity) || quantity <= 0) return { error: "Please enter the quantity available." };

  return {
    values: {
      expected_harvest_date: harvest,
      delivery_window_start: start,
      delivery_window_end: end,
      quantity_available: quantity,
    },
  };
}

export async function saveBatch(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await adminClient();
  const productId = text(formData, "product_id");
  const batchId = text(formData, "batch_id");
  const parsed = readBatch(formData);
  if (parsed.error) return { error: parsed.error };

  const { error } = batchId
    ? await supabase.from("harvest_batches").update(parsed.values!).eq("id", batchId)
    : await supabase.from("harvest_batches").insert({ ...parsed.values!, product_id: productId });

  if (error) {
    if (error.message.includes("quantity_booked")) {
      return { error: "Quantity can't be less than what customers have already booked." };
    }
    return { error: `Could not save harvest batch: ${error.message}` };
  }

  redirect(`/admin/products/${productId}?notice=${encodeURIComponent(batchId ? "Harvest batch updated." : "Harvest batch added.")}`);
}

export async function deleteBatch(formData: FormData) {
  const supabase = await adminClient();
  const productId = text(formData, "product_id");
  const { error } = await supabase.from("harvest_batches").delete().eq("id", text(formData, "batch_id"));
  const notice = error
    ? "This batch has bookings and can't be deleted."
    : "Harvest batch deleted.";
  redirect(`/admin/products/${productId}?notice=${encodeURIComponent(notice)}`);
}

// ---------- Orders ----------

export async function updateOrder(formData: FormData) {
  const supabase = await adminClient();
  const id = text(formData, "id");
  const status = text(formData, "status") || null;
  const payment = text(formData, "payment_status") || null;
  const { error } = await supabase.rpc("admin_update_order", {
    p_id: id,
    p_status: status,
    p_payment_status: payment,
  });
  const notice = error ? error.message : "Order updated.";
  redirect(`/admin/orders/${id}?notice=${encodeURIComponent(notice)}`);
}

// ---------- Delivery settings ----------

export async function updateSettings(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await adminClient();
  const pincodes = text(formData, "pincodes")
    .split(/[\s,]+/)
    .filter(Boolean);
  const bad = pincodes.find((p) => !/^[1-9][0-9]{5}$/.test(p));
  if (bad) return { error: `"${bad}" isn't a valid 6-digit PIN code.` };

  const charge = Number(text(formData, "delivery_charge") || "0");
  const minimum = Number(text(formData, "minimum_order") || "0");
  if (!Number.isFinite(charge) || charge < 0) return { error: "Please enter a valid delivery charge." };
  if (!Number.isFinite(minimum) || minimum < 0) return { error: "Please enter a valid minimum order." };

  const { error } = await supabase
    .from("settings")
    .update({
      delivery_pincodes: [...new Set(pincodes)],
      delivery_charge_paise: Math.round(charge * 100),
      minimum_order_paise: Math.round(minimum * 100),
    })
    .eq("id", true);
  if (error) return { error: `Could not save settings: ${error.message}` };
  return { message: "Settings saved." };
}
