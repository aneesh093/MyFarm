"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart-store";

export function CartButton() {
  const items = useCart();
  const count = items.length;
  return (
    <Link
      href="/cart"
      className="relative inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm font-medium text-stone-800 shadow-sm transition hover:border-leaf-500"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <path d="M5 7h14l-1.2 10.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 7Z" strokeLinejoin="round" />
        <path d="M9 7V6a3 3 0 0 1 6 0v1" strokeLinecap="round" />
      </svg>
      <span>Basket</span>
      {count > 0 && (
        <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-harvest px-1 text-xs font-bold text-leaf-900">
          {count}
        </span>
      )}
    </Link>
  );
}
