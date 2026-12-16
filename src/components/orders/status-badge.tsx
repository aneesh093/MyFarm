import { STATUS_LABELS, type OrderStatus } from "@/lib/types";

const STYLES: Record<OrderStatus, string> = {
  booked: "bg-sky-50 text-sky-800",
  confirmed: "bg-indigo-50 text-indigo-800",
  packed: "bg-harvest/15 text-soil",
  out_for_delivery: "bg-orange-50 text-orange-800",
  delivered: "bg-leaf-50 text-leaf-800",
  cancelled: "bg-stone-100 text-stone-600",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${STYLES[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}
