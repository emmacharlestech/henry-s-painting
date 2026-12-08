"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { SentPanel, sendViaWhatsApp } from "@/components/forms/whatsapp-submit";
import { buttonClass } from "@/components/ui/button";
import { Field, Input, Select, Textarea, describedBy } from "@/components/ui/fields";
import { WhatsAppIcon } from "@/components/ui/icons";
import { EmptyState } from "@/components/ui/primitives";
import { formatNaira } from "@/lib/format";
import { CartError, CartSkeleton, useResolvedCart } from "./cart-view";

const STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River", "Delta",
  "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT (Abuja)", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina",
  "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers",
  "Sokoto", "Taraba", "Yobe", "Zamfara",
];

type Errors = Partial<Record<string, string>>;

/**
 * Phase 3 checkout: collects delivery details and sends the order to the studio on WhatsApp.
 * Phase 5 replaces the submit step with server-side Paystack initialisation and verification;
 * the form fields stay the same.
 */
export function CheckoutForm() {
  const p = useId();
  const { purchasable, subtotal, loading, failed } = useResolvedCart();
  const [errors, setErrors] = useState<Errors>({});
  const [sentUrl, setSentUrl] = useState<string | null>(null);
  const [d, setD] = useState({ name: "", phone: "", email: "", address: "", city: "", state: "", notes: "" });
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

  const err = (k: string) => ({ "aria-invalid": !!errors[k], "aria-describedby": describedBy(`${p}-${k}`, undefined, errors[k]) });

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_22rem] lg:gap-14">
      <form
        noValidate
        className="flex flex-col gap-10"
        onSubmit={(e) => {
          e.preventDefault();
          const errs: Errors = {};
          if (d.name.trim().length < 2) errs.name = "Enter your full name.";
          if (!/^\+?[\d\s-]{10,15}$/.test(d.phone.trim())) errs.phone = "Enter a phone number we can reach you on.";
          if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) errs.email = "Check the email address.";
          if (d.address.trim().length < 5) errs.address = "Enter your delivery address.";
          if (d.city.trim().length < 2) errs.city = "Enter your city or town.";
          if (!d.state) errs.state = "Choose your state.";
          setErrors(errs);
          const first = Object.keys(errs)[0];
          if (first) return document.getElementById(`${p}-${first}`)?.focus();
          setSentUrl(
            sendViaWhatsApp([
              "*New order from the website*",
              ...purchasable.map((l) => `• ${l.artwork.title}${l.qty > 1 ? ` × ${l.qty}` : ""} — ${formatNaira(l.artwork.priceKobo * l.qty)}`),
              `Subtotal: ${formatNaira(subtotal)} (delivery to be confirmed)`,
              "",
              `Name: ${d.name.trim()}`,
              `Phone: ${d.phone.trim()}`,
              d.email && `Email: ${d.email.trim()}`,
              `Deliver to: ${d.address.trim()}, ${d.city.trim()}, ${d.state}`,
              d.notes && `Notes: ${d.notes.trim()}`,
            ]),
          );
        }}
      >
        <fieldset className="grid gap-6 sm:grid-cols-2">
          <legend className="mb-6 font-serif text-2xl text-navy">Contact details</legend>
          <Field id={`${p}-name`} label="Full name" required error={errors.name}>
            <Input id={`${p}-name`} autoComplete="name" value={d.name} onChange={set("name")} {...err("name")} />
          </Field>
          <Field id={`${p}-phone`} label="Phone / WhatsApp" required error={errors.phone}>
            <Input id={`${p}-phone`} type="tel" autoComplete="tel" value={d.phone} onChange={set("phone")} {...err("phone")} />
          </Field>
          <Field id={`${p}-email`} label="Email" error={errors.email} className="sm:col-span-2">
            <Input id={`${p}-email`} type="email" autoComplete="email" value={d.email} onChange={set("email")} {...err("email")} />
          </Field>
        </fieldset>

        <fieldset className="grid gap-6 sm:grid-cols-2">
          <legend className="mb-2 font-serif text-2xl text-navy">Delivery</legend>
          <p className="text-sm text-stone sm:col-span-2">We deliver anywhere in Nigeria. The studio confirms the delivery cost for your location before you pay.</p>
          <Field id={`${p}-address`} label="Street address" required error={errors.address} className="sm:col-span-2">
            <Input id={`${p}-address`} autoComplete="street-address" value={d.address} onChange={set("address")} {...err("address")} />
          </Field>
          <Field id={`${p}-city`} label="City or town" required error={errors.city}>
            <Input id={`${p}-city`} autoComplete="address-level2" value={d.city} onChange={set("city")} {...err("city")} />
          </Field>
          <Field id={`${p}-state`} label="State" required error={errors.state}>
            <Select id={`${p}-state`} autoComplete="address-level1" value={d.state} onChange={set("state")} {...err("state")}>
              <option value="">Choose your state</option>
              {STATES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
          </Field>
          <Field id={`${p}-notes`} label="Delivery notes" className="sm:col-span-2">
            <Textarea id={`${p}-notes`} rows={3} value={d.notes} onChange={set("notes")} placeholder="Landmarks, best time to deliver, gift message" />
          </Field>
        </fieldset>

        <div className="flex flex-col gap-4 border-t border-line pt-6">
          <p className="border-l-2 border-gold-deep bg-paper px-4 py-3 text-[13px] leading-6 text-stone">
            <strong className="font-medium text-charcoal">Online card payment is coming soon.</strong> For now, your order is sent to the studio on
            WhatsApp. Henry confirms availability and delivery, then shares secure payment details. No payment is taken on this page.
          </p>
          <button type="submit" className={buttonClass("primary", "md", "w-full sm:w-auto sm:self-start")}>
            <WhatsAppIcon size={18} /> Send order on WhatsApp
          </button>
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
          <div className="flex justify-between">
            <dt className="text-stone">Delivery</dt>
            <dd className="text-stone">Confirmed by the studio</dd>
          </div>
        </dl>
        <Link href="/cart" className="text-sm text-stone underline underline-offset-4 hover:text-navy">
          Edit cart
        </Link>
      </aside>
    </div>
  );
}
