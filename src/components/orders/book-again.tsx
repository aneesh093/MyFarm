"use client";

import { useRouter } from "next/navigation";
import { cart, type CartItem } from "@/lib/cart-store";
import { cardClass, secondaryButtonClass } from "@/components/ui";

// Puts the items of a past order back in the basket, using today's harvests and prices.
export function BookAgain({ items, unavailable }: { items: CartItem[]; unavailable: string[] }) {
  const router = useRouter();

  function bookAgain() {
    items.forEach((item) => cart.add(item));
    router.push("/cart");
  }

  return (
    <div className={`${cardClass} p-5 text-sm`}>
      <h2 className="font-semibold text-stone-900">Book the same again</h2>
      {items.length > 0 ? (
        <>
          <p className="mb-3 mt-1 text-stone-500">
            Adds these items to your basket from the next harvest, at today&apos;s prices.
          </p>
          <button type="button" onClick={bookAgain} className={secondaryButtonClass}>
            Book again
          </button>
        </>
      ) : (
        <p className="mt-1 text-stone-500">None of these items have a harvest open for booking right now.</p>
      )}
      {items.length > 0 && unavailable.length > 0 && (
        <p className="mt-3 text-stone-500">Not available right now: {unavailable.join(", ")}.</p>
      )}
    </div>
  );
}
