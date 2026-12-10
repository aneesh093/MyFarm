export const CATEGORIES = ["vegetables", "fruits", "grains", "dairy", "others"] as const;
export type Category = (typeof CATEGORIES)[number];

export const UNITS = ["kg", "g", "litre", "dozen", "piece", "bunch"] as const;

export type HarvestBatch = {
  id: string;
  product_id: string;
  expected_harvest_date: string;
  quantity_available: number;
  quantity_booked: number;
  delivery_window_start: string;
  delivery_window_end: string;
};

export type Product = {
  id: string;
  name: string;
  category: Category;
  description: string | null;
  organic_note: string | null;
  price_paise: number;
  unit: string;
  image_url: string | null;
  is_active: boolean;
};

export type ProductWithBatches = Product & { harvest_batches: HarvestBatch[] };

export type FormState = { error?: string; message?: string };

export function todayIso(): string {
  // Farm is in India, so "today" follows India time.
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

// Batches a customer can still book: harvest not past and quantity left.
export function bookableBatches(batches: HarvestBatch[]): HarvestBatch[] {
  const today = todayIso();
  return batches
    .filter((b) => b.delivery_window_end >= today && b.quantity_available - b.quantity_booked > 0)
    .sort((a, b) => a.delivery_window_start.localeCompare(b.delivery_window_start));
}
