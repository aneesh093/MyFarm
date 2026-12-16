"use client";

import { useEffect } from "react";
import { cart } from "@/lib/cart-store";

// Empties the basket once, after an order has been placed.
export function ClearCart() {
  useEffect(() => {
    cart.clear();
  }, []);
  return null;
}
