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

export const ORDER_STATUSES = ["booked", "confirmed", "packed", "out_for_delivery", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  booked: "Booked",
  confirmed: "Confirmed",
  packed: "Packed",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export type OrderItem = {
  id: string;
  product_id: string;
  product_name: string;
  image_url: string | null;
  unit: string;
  quantity: number;
  price_paise: number;
};

export type Order = {
  id: string;
  order_number: number;
  customer_name: string;
  customer_phone: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  pincode: string;
  notes: string | null;
  delivery_window_start: string;
  delivery_window_end: string;
  payment_method: "cod" | "online";
  payment_status: "pending" | "paid" | "refunded";
  status: OrderStatus;
  subtotal_paise: number;
  delivery_charge_paise: number;
  total_paise: number;
  created_at: string;
  items: OrderItem[];
};
