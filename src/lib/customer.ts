import "server-only";
import { createClient } from "@/lib/supabase/server";

export type Customer = { id: string; name: string | null; phone: string };
export type SavedAddress = { id: string; name: string | null; line1: string; line2: string | null; city: string; pincode: string };

// The signed-in customer (mobile OTP login), or null for visitors and admins.
export async function getCustomer(): Promise<Customer | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("customers").select("id, name, phone").eq("id", user.id).maybeSingle();
  return data?.phone ? (data as Customer) : null;
}

export async function getSavedAddresses(): Promise<SavedAddress[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("addresses")
    .select("id, name, line1, line2, city, pincode")
    .order("created_at", { ascending: false });
  return (data ?? []) as SavedAddress[];
}
