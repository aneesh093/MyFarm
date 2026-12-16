import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { SiteFooter, SiteHeader } from "@/components/shop/site-header";
import { CartView } from "@/components/cart/cart-view";
import { getCustomer, getSavedAddresses } from "@/lib/customer";
import { customerLoginEnabled } from "@/lib/features";

async function Checkout() {
  const supabase = await createClient();
  const customer = customerLoginEnabled ? await getCustomer() : null;
  const address = customer ? (await getSavedAddresses())[0] ?? null : null;
  const { data } = await supabase
    .from("settings")
    .select("delivery_charge_paise, minimum_order_paise, delivery_pincodes")
    .maybeSingle();

  return (
    <CartView
      loginEnabled={customerLoginEnabled}
      customer={customer}
      savedAddress={address}
      settings={{
        deliveryChargePaise: data?.delivery_charge_paise ?? 0,
        minimumOrderPaise: data?.minimum_order_paise ?? 0,
        pincodes: data?.delivery_pincodes ?? [],
      }}
    />
  );
}

export default function CartPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <h1 className="mb-6 font-display text-3xl font-semibold text-stone-900">Your basket</h1>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/70" />}>
          <Checkout />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
