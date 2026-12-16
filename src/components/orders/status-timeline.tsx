import { STATUS_LABELS, type OrderStatus } from "@/lib/types";

const STEPS: OrderStatus[] = ["booked", "confirmed", "packed", "out_for_delivery", "delivered"];

export function StatusTimeline({ status }: { status: OrderStatus }) {
  if (status === "cancelled") {
    return <p className="rounded-2xl bg-stone-100 p-4 font-medium text-stone-700">This order was cancelled.</p>;
  }
  const current = STEPS.indexOf(status);
  return (
    <ol className="grid grid-cols-5 gap-2">
      {STEPS.map((step, i) => {
        const done = i <= current;
        return (
          <li key={step} className="flex flex-col items-center text-center">
            <div className="flex w-full items-center">
              <span className={`h-0.5 flex-1 ${i === 0 ? "invisible" : done ? "bg-leaf-600" : "bg-stone-200"}`} />
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${
                  done ? "bg-leaf-700 text-white" : "border-2 border-stone-200 bg-white text-stone-400"
                } ${i === current ? "ring-4 ring-leaf-600/20" : ""}`}
              >
                {done ? "✓" : i + 1}
              </span>
              <span className={`h-0.5 flex-1 ${i === STEPS.length - 1 ? "invisible" : i < current ? "bg-leaf-600" : "bg-stone-200"}`} />
            </div>
            <span className={`mt-2 text-xs sm:text-sm ${done ? "font-medium text-stone-900" : "text-stone-400"}`}>
              {STATUS_LABELS[step]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
