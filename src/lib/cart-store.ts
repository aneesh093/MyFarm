"use client";

import { useSyncExternalStore } from "react";

// The cart lives in the browser (localStorage), so it survives page reloads without an account.
// Prices and stock are checked again on the server when the order is placed.

export type CartItem = {
  batchId: string;
  productId: string;
  name: string;
  unit: string;
  pricePaise: number;
  imageUrl: string | null;
  deliveryStart: string;
  deliveryEnd: string;
  quantity: number;
  maxQuantity: number;
};

const KEY = "myfarm-cart";
const EMPTY: CartItem[] = [];
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedItems: CartItem[] = EMPTY;

function read(): CartItem[] {
  const raw = window.localStorage.getItem(KEY);
  if (raw === cachedRaw) return cachedItems;
  cachedRaw = raw;
  try {
    const parsed = raw ? JSON.parse(raw) : [];
    cachedItems = Array.isArray(parsed) ? parsed : EMPTY;
  } catch {
    cachedItems = EMPTY;
  }
  return cachedItems;
}

function write(items: CartItem[]) {
  window.localStorage.setItem(KEY, JSON.stringify(items));
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => e.key === KEY && listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useCart() {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  return items;
}

export function quantityStep(unit: string): number {
  return unit === "kg" || unit === "litre" ? 0.5 : 1;
}

export function roundQty(q: number): number {
  return Math.round(q * 100) / 100;
}

export const cart = {
  add(item: CartItem) {
    const items = read();
    const existing = items.find((i) => i.batchId === item.batchId);
    const next = existing
      ? items.map((i) =>
          i.batchId === item.batchId
            ? { ...item, quantity: roundQty(Math.min(item.maxQuantity, i.quantity + item.quantity)) }
            : i,
        )
      : [...items, item];
    write(next);
  },
  setQuantity(batchId: string, quantity: number) {
    write(read().map((i) => (i.batchId === batchId ? { ...i, quantity: roundQty(Math.max(0, Math.min(i.maxQuantity, quantity))) } : i)).filter((i) => i.quantity > 0));
  },
  remove(batchId: string) {
    write(read().filter((i) => i.batchId !== batchId));
  },
  clear() {
    write([]);
  },
};

export function cartSubtotal(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + Math.round(i.quantity * i.pricePaise), 0);
}
