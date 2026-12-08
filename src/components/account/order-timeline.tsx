import { StatusBadge, formatDate } from "./status";

const STEPS = ["pending_payment", "paid", "processing", "ready", "shipped", "delivered"] as const;
const LABEL: Record<string, string> = {
  pending_payment: "Order placed",
  paid: "Payment confirmed",
  processing: "Being prepared",
  ready: "Ready",
  shipped: "On its way",
  delivered: "Delivered",
};

/** Progress steps plus the dated history recorded for the order. */
export function OrderTimeline({ status, history }: { status: string; history: { status: string; note: string | null; at: string }[] }) {
  const reached = new Set(history.map((h) => h.status));
  const ended = status === "cancelled" || status === "refunded";
  return (
    <div className="flex flex-col gap-8">
      {!ended && (
        <ol className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {STEPS.map((s) => {
            const done = reached.has(s) || STEPS.indexOf(s) <= STEPS.indexOf(status as (typeof STEPS)[number]);
            return (
              <li key={s} className="flex flex-col gap-2" aria-current={s === status ? "step" : undefined}>
                <span className={done ? "h-1 bg-navy" : "h-1 bg-line"} />
                <span className={done ? "text-[12px] text-navy" : "text-[12px] text-stone"}>{LABEL[s]}</span>
              </li>
            );
          })}
        </ol>
      )}
      <ol className="flex flex-col gap-4 border-l border-line pl-5">
        {[...history].reverse().map((h, i) => (
          <li key={`${h.status}-${h.at}-${i}`} className="relative flex flex-col gap-1">
            <span aria-hidden="true" className="absolute top-1.5 -left-[1.4rem] h-2 w-2 rounded-full bg-navy" />
            <StatusBadge status={h.status} />
            {h.note && <p className="text-sm text-charcoal">{h.note}</p>}
            <p className="text-[13px] text-stone">{formatDate(h.at)}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
