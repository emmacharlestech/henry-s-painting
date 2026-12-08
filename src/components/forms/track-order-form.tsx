"use client";

import { useSearchParams } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { trackOrder, type TrackResult } from "@/app/actions/checkout";
import { OrderTimeline } from "@/components/account/order-timeline";
import { buttonClass } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/fields";
import { formatNaira } from "@/lib/format";
import { FormMessage } from "./whatsapp-submit";

export function TrackOrderForm() {
  const p = useId();
  const params = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(params.get("order") ?? "");
  const [email, setEmail] = useState("");
  const [result, setResult] = useState<TrackResult | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex flex-col gap-10">
      <form
        noValidate
        className="grid gap-6 border border-line bg-paper p-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-8"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => setResult(await trackOrder({ orderNumber, email })));
        }}
      >
        <Field id={`${p}-order`} label="Order number" required hint="For example HA-001001">
          <Input id={`${p}-order`} value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} autoComplete="off" aria-describedby={`${p}-order-hint`} />
        </Field>
        <Field id={`${p}-email`} label="Email used at checkout" required>
          <Input id={`${p}-email`} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <button type="submit" disabled={pending} className={buttonClass("primary")}>
          {pending ? "Looking up…" : "Track order"}
        </button>
      </form>

      {result && !result.ok && <FormMessage message={result.message} />}
      {result?.ok && (
        <section aria-live="polite" className="flex flex-col gap-6 border border-line bg-paper p-6 sm:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-2xl text-navy tabular-nums">{result.order.order_number}</h2>
            <p className="text-sm text-stone">
              {result.order.items.map((i) => `${i.title}${i.quantity > 1 ? ` × ${i.quantity}` : ""}`).join(", ")} · {formatNaira(Number(result.order.total_kobo))}
            </p>
          </div>
          {!result.order.delivery_fee_confirmed && result.order.status !== "cancelled" && (
            <p className="border-l-2 border-gold-deep pl-4 text-sm text-charcoal">The studio will contact you to confirm the delivery cost for your location.</p>
          )}
          <OrderTimeline status={result.order.status} history={result.order.history} />
        </section>
      )}
    </div>
  );
}
