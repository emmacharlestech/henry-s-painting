"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { placeOrder } from "@/app/actions/checkout";
import { FormMessage, Honeypot, SentPanel, sendViaWhatsApp } from "@/components/forms/whatsapp-submit";
import { buttonClass } from "@/components/ui/button";
import { Field, Input, Select, Textarea, describedBy } from "@/components/ui/fields";
import { WhatsAppIcon } from "@/components/ui/icons";
import { EmptyState } from "@/components/ui/primitives";
import { cn, formatNaira } from "@/lib/format";
import { validateCheckout, type CheckoutInput, type Errors } from "@/lib/validation";
import { CartError, CartSkeleton, useResolvedCart } from "./cart-view";

export const NIGERIAN_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River", "Delta",
  "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT (Abuja)", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina",
  "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers",
  "Sokoto", "Taraba", "Yobe", "Zamfara",
];

export interface CheckoutOptions {
  paymentsEnabled: boolean;
  zones: { name: string; states: string[]; feeKobo: number; estimatedDays: string | null }[];
  pickupEnabled: boolean;
  pickupNote: string | null;
}

/**
 * Checkout. With Paystack configured, the server creates the order (prices and delivery
 * worked out in the database) and sends the customer to Paystack's secure page.
 * Without it, the order is sent to the studio on WhatsApp.
 */
export function CheckoutForm({ paymentsEnabled, zones, pickupEnabled, pickupNote }: CheckoutOptions) {
  const p = useId();
  const { purchasable, subtotal, loading, failed } = useResolvedCart();
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [sentUrl, setSentUrl] = useState<string | null>(null);
  const [redirecting, setRedirecting] = useState(false);
  const [website, setWebsite] = useState("");
  const [pending, startTransition] = useTransition();
  const [d, setD] = useState<Omit<CheckoutInput, "items" | "website">>({
    name: "",
    phone: "",
    email: "",
    fulfilment: "delivery",
    address: "",
    city: "",
    state: "",
    notes: "",
  });
  const set = (k: keyof typeof d) => (e: { target: { value: string } }) => setD((x) => ({ ...x, [k]: e.target.value }));

  if (sentUrl) {
    return (
      <SentPanel
        title="Your order is ready to send"
        body="WhatsApp has opened with your order. Press send and the studio will confirm availability, the delivery cost and how to pay."
        note="Your cart is kept until the studio confirms your order."
        url={sentUrl}
      />
    );
  }
  if (failed) return <CartError />;
  if (loading) return <CartSkeleton />;
  if (purchasable.length === 0) {
    return <EmptyState title="Nothing to check out" body="Your cart is empty or the pieces in it are no longer available." action={{ label: "Explore the collection", href: "/shop" }} />;
  }

  const zone = d.fulfilment === "delivery" && d.state ? zones.find((z) => z.states.includes(d.state)) : undefined;
  const deliveryKnown = d.fulfilment === "pickup" || Boolean(zone);
  const deliveryKobo = d.fulfilment === "pickup" ? 0 : zone?.feeKobo ?? 0;
  const total = subtotal + deliveryKobo;
  const err = (k: string) => ({ id: `${p}-${k}`, "aria-invalid": !!errors[k], "aria-describedby": describedBy(`${p}-${k}`, undefined, errors[k]) });
  const busy = pending || redirecting;

  function submit() {
    setMessage(null);
    const input: CheckoutInput = { ...d, items: purchasable.map((l) => ({ slug: l.artwork.slug, qty: l.qty })), website };
    const errs = validateCheckout(input);
    if (!paymentsEnabled && !d.email) delete errs.email; // email optional when ordering by WhatsApp
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) return document.getElementById(`${p}-${first}`)?.focus();

    if (!paymentsEnabled) {
      setSentUrl(
        sendViaWhatsApp([
          "*New order from the website*",
          ...purchasable.map((l) => `• ${l.artwork.title}${l.qty > 1 ? ` × ${l.qty}` : ""} — ${formatNaira(l.artwork.priceKobo * l.qty)}`),
          `Subtotal: ${formatNaira(subtotal)} (delivery to be confirmed)`,
          "",
          `Name: ${d.name.trim()}`,
          `Phone: ${d.phone.trim()}`,
          d.email && `Email: ${d.email.trim()}`,
          d.fulfilment === "pickup" ? "Collect from the studio" : `Deliver to: ${d.address.trim()}, ${d.city.trim()}, ${d.state}`,
          d.notes && `Notes: ${d.notes.trim()}`,
        ]),
      );
      return;
    }

    startTransition(async () => {
      const res = await placeOrder(input);
      if (res.ok) {
        setRedirecting(true);
        window.location.assign(res.redirectTo); // Paystack's secure checkout page
        return;
      }
      if (res.errors) {
        setErrors(res.errors);
        const f = Object.keys(res.errors)[0];
        if (f) document.getElementById(`${p}-${f}`)?.focus();
      }
      setMessage(res.message ?? null);
    });
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_22rem] lg:gap-14">
      <form
        noValidate
        className="relative flex flex-col gap-10"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Honeypot value={website} onChange={setWebsite} />
        <fieldset className="grid gap-6 sm:grid-cols-2">
          <legend className="mb-6 font-serif text-2xl text-navy">Contact details</legend>
          <Field id={`${p}-name`} label="Full name" required error={errors.name}>
            <Input {...err("name")} autoComplete="name" value={d.name} onChange={set("name")} />
          </Field>
          <Field id={`${p}-phone`} label="Phone / WhatsApp" required error={errors.phone}>
            <Input {...err("phone")} type="tel" autoComplete="tel" value={d.phone} onChange={set("phone")} />
          </Field>
          <Field id={`${p}-email`} label="Email" required={paymentsEnabled} hint={paymentsEnabled ? "We send your receipt and order updates here." : undefined} error={errors.email} className="sm:col-span-2">
            <Input {...err("email")} type="email" autoComplete="email" value={d.email} onChange={set("email")} />
          </Field>
        </fieldset>

        <fieldset className="grid gap-6 sm:grid-cols-2">
          <legend className="mb-2 font-serif text-2xl text-navy">{pickupEnabled ? "Delivery or collection" : "Delivery"}</legend>
          {pickupEnabled && (
            <div role="radiogroup" aria-label="How would you like to receive your order?" className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
              {(["delivery", "pickup"] as const).map((f) => (
                <label key={f} className={cn("flex cursor-pointer flex-col gap-1 border p-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-gold-deep", d.fulfilment === f ? "border-navy bg-ivory" : "border-line")}>
                  <input type="radio" name="fulfilment" value={f} checked={d.fulfilment === f} onChange={set("fulfilment")} className="sr-only" />
                  <span className="font-medium">{f === "delivery" ? "Deliver to me" : "Collect from the studio"}</span>
                  <span className="text-[13px] text-stone">{f === "delivery" ? "Anywhere in Nigeria" : pickupNote ?? "Shop No. 20, De Patricks Plaza, Awka"}</span>
                </label>
              ))}
            </div>
          )}
          {d.fulfilment === "delivery" && (
            <>
              <p className="text-sm text-stone sm:col-span-2">We deliver anywhere in Nigeria.</p>
              <Field id={`${p}-address`} label="Street address" required error={errors.address} className="sm:col-span-2">
                <Input {...err("address")} autoComplete="street-address" value={d.address} onChange={set("address")} />
              </Field>
              <Field id={`${p}-city`} label="City or town" required error={errors.city}>
                <Input {...err("city")} autoComplete="address-level2" value={d.city} onChange={set("city")} />
              </Field>
              <Field id={`${p}-state`} label="State" required error={errors.state}>
                <Select {...err("state")} autoComplete="address-level1" value={d.state} onChange={set("state")}>
                  <option value="">Choose your state</option>
                  {NIGERIAN_STATES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </Select>
              </Field>
            </>
          )}
          <Field id={`${p}-notes`} label={d.fulfilment === "delivery" ? "Delivery notes" : "Notes for the studio"} error={errors.notes} className="sm:col-span-2">
            <Textarea {...err("notes")} rows={3} value={d.notes} onChange={set("notes")} placeholder="Landmarks, best time to deliver, gift message" />
          </Field>
        </fieldset>

        <div className="flex flex-col gap-4 border-t border-line pt-6">
          <FormMessage message={message} />
          {paymentsEnabled ? (
            <>
              <button type="submit" disabled={busy} className={buttonClass("primary", "md", "w-full sm:w-auto sm:self-start")}>
                {redirecting ? "Opening secure payment…" : pending ? "Creating your order…" : `Pay ${formatNaira(total)} securely`}
              </button>
              <p className="text-[13px] leading-6 text-stone">
                You&apos;ll pay on Paystack&apos;s secure page by card, bank transfer or USSD. We never see or store your card details.
                {!deliveryKnown && d.state && " Delivery to your state is confirmed and arranged by the studio after you pay."}
              </p>
            </>
          ) : (
            <>
              <p className="border-l-2 border-gold-deep bg-paper px-4 py-3 text-[13px] leading-6 text-stone">
                <strong className="font-medium text-charcoal">Online card payment is coming soon.</strong> For now, your order is sent to the studio on
                WhatsApp. Henry confirms availability and delivery, then shares payment details. No payment is taken on this page.
              </p>
              <button type="submit" className={buttonClass("primary", "md", "w-full sm:w-auto sm:self-start")}>
                <WhatsAppIcon size={18} /> Send order on WhatsApp
              </button>
            </>
          )}
        </div>
      </form>

      <aside className="flex h-fit flex-col gap-5 border border-line bg-paper p-6 lg:sticky lg:top-28" aria-label="Order summary">
        <h2 className="text-2xl text-navy">Your order</h2>
        <ul className="flex flex-col gap-3 text-sm">
          {purchasable.map((l) => (
            <li key={l.artwork.slug} className="flex justify-between gap-4">
              <span>
                {l.artwork.title}
                {l.qty > 1 && <span className="text-stone"> × {l.qty}</span>}
              </span>
              <span className="tabular-nums">{formatNaira(l.artwork.priceKobo * l.qty)}</span>
            </li>
          ))}
        </ul>
        <dl className="flex flex-col gap-3 border-t border-line pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-stone">Subtotal</dt>
            <dd className="tabular-nums">{formatNaira(subtotal)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-stone">{d.fulfilment === "pickup" ? "Collection" : "Delivery"}</dt>
            <dd className="text-right tabular-nums">
              {d.fulfilment === "pickup" ? "Free" : zone ? formatNaira(zone.feeKobo) : d.state ? "Confirmed by the studio" : "Choose your state"}
              {zone?.estimatedDays && <span className="block text-[12px] text-stone">{zone.estimatedDays}</span>}
            </dd>
          </div>
        </dl>
        <div className="flex justify-between border-t border-line pt-4 font-medium">
          <span>{deliveryKnown ? "Total" : "Total before delivery"}</span>
          <span className="tabular-nums">{formatNaira(total)}</span>
        </div>
        <Link href="/cart" className="text-sm text-stone underline underline-offset-4 hover:text-navy">
          Edit cart
        </Link>
      </aside>
    </div>
  );
}
