import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/admin/page-header";
import { SettingsForm } from "@/components/admin/settings-form";

async function Settings() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("settings")
    .select("delivery_pincodes, delivery_charge_paise, minimum_order_paise")
    .maybeSingle();
  return (
    <SettingsForm
      pincodes={data?.delivery_pincodes ?? []}
      deliveryChargePaise={data?.delivery_charge_paise ?? 0}
      minimumOrderPaise={data?.minimum_order_paise ?? 0}
    />
  );
}

export const instant = false;

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Delivery" subtitle="Where you deliver, and what it costs." />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-white/70" />}>
        <Settings />
      </Suspense>
    </>
  );
}
