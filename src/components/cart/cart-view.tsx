"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/lib/cart-store";
import { formatNaira } from "@/lib/format";
import type { ArtworkImage, ArtworkKind, ArtworkStatus } from "@/lib/types";
import { buttonClass } from "@/components/ui/button";
import { MinusIcon, PlusIcon } from "@/components/ui/icons";
import { EmptyState } from "@/components/ui/primitives";

export interface CartArtwork {
  slug: string;
  title: string;
  medium: string;
  kind: ArtworkKind;
  priceKobo: number;
  stock: number;
  status: ArtworkStatus;
  image: ArtworkImage;
}

export interface ResolvedLine {
  artwork: CartArtwork;
  qty: number;
  max: number;
  unavailable: boolean;
}

/**
 * Joins cart lines with live catalogue details from /api/cart-items.
 * Prices always come from the catalogue, never from browser storage.
 * Pieces that have been removed from the catalogue are dropped from the cart.
 */
export function useResolvedCart() {
  const cart = useCart();
  const key = cart.lines.map((l) => l.slug).sort().join(",");
  const [fetched, setFetched] = useState<{ key: string; items: CartArtwork[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const { remove } = cart;

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    fetch(`/api/cart-items?slugs=${encodeURIComponent(key)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((body: { items: CartArtwork[] }) => {
        if (cancelled) return;
        setFailed(false);
        setFetched({ key, items: body.items });
        const found = new Set(body.items.map((i) => i.slug));
        key.split(",").filter((s) => !found.has(s)).forEach(remove);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [key, remove]);

  const items = fetched?.items ?? [];
  const lines: ResolvedLine[] = cart.lines.flatMap((l) => {
    const artwork = items.find((a) => a.slug === l.slug);
    if (!artwork) return [];
    const max = Math.max(1, artwork.kind === "original" ? 1 : artwork.stock);
    return [{ artwork, qty: Math.min(l.qty, max), max, unavailable: artwork.status !== "available" }];
  });
  const purchasable = lines.filter((l) => !l.unavailable);
  const subtotal = purchasable.reduce((n, l) => n + l.artwork.priceKobo * l.qty, 0);
  const loading = Boolean(key) && fetched?.key !== key && !failed;
  return { cart, lines, purchasable, subtotal, loading, failed, empty: cart.lines.length === 0 };
}

export function CartSkeleton() {
  return (
    <div aria-label="Loading your cart" className="flex flex-col gap-4">
      {[0, 1].map((i) => (
        <div key={i} className="grid grid-cols-[5.5rem_1fr] gap-5 border-b border-line py-6">
          <div className="aspect-[4/5] animate-pulse rounded-lg bg-line/60" />
          <div className="flex flex-col gap-2">
            <div className="h-5 w-1/2 animate-pulse bg-line/60" />
            <div className="h-4 w-1/3 animate-pulse bg-line/60" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CartError() {
  return (
    <EmptyState title="We couldn't load your cart" body="Check your internet connection and refresh the page. Your cart is still saved." action={{ label: "Back to the shop", href: "/shop" }} />
  );
}

export function CartView() {
  const { cart, lines, purchasable, subtotal, loading, failed, empty } = useResolvedCart();

  if (failed) return <CartError />;
  if (loading) return <CartSkeleton />;
  if (empty || lines.length === 0) {
    return (
      <EmptyState
        title="Your cart is empty"
        body="Browse the collection to find a piece you love, or commission one made for you."
        action={{ label: "Explore the collection", href: "/shop" }}
      />
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_22rem] lg:gap-14">
      <ul className="flex flex-col border-t border-line">
        {lines.map(({ artwork, qty, max, unavailable }) => (
          <li key={artwork.slug} className="grid grid-cols-[5.5rem_1fr] gap-5 border-b border-line py-6 sm:grid-cols-[7rem_1fr_auto]">
            <Link href={`/artwork/${artwork.slug}`} className="relative block aspect-[4/5] overflow-hidden rounded-lg bg-paper ring-1 ring-line">
              <Image src={artwork.image.src} alt={artwork.image.alt} unoptimized={artwork.image.src.endsWith(".svg")} fill sizes="112px" className="rounded-md object-cover p-1.5" />
            </Link>
            <div className="flex flex-col gap-1">
              <Link href={`/artwork/${artwork.slug}`} className="font-serif text-xl text-navy hover:underline">
                {artwork.title}
              </Link>
              <p className="text-[13px] text-stone">{artwork.medium}</p>
              <p className="text-[13px] text-stone">{artwork.kind === "original" ? "Original" : "Print"}</p>
              {unavailable && (
                <p role="alert" className="mt-1 text-[13px] text-danger">
                  This piece is no longer available and won&apos;t be included in your order.
                </p>
              )}
              <div className="mt-3 flex items-center gap-5">
                {max > 1 && !unavailable && (
                  <div className="inline-flex items-center border border-line">
                    <button type="button" aria-label={`Decrease quantity of ${artwork.title}`} className="flex h-11 w-11 items-center justify-center disabled:opacity-40" disabled={qty <= 1} onClick={() => cart.setQty(artwork.slug, qty - 1, max)}>
                      <MinusIcon size={16} />
                    </button>
                    <span className="w-8 text-center text-sm tabular-nums" aria-live="polite">
                      {qty}
                    </span>
                    <button type="button" aria-label={`Increase quantity of ${artwork.title}`} className="flex h-11 w-11 items-center justify-center disabled:opacity-40" disabled={qty >= max} onClick={() => cart.setQty(artwork.slug, qty + 1, max)}>
                      <PlusIcon size={16} />
                    </button>
                  </div>
                )}
                <button type="button" className="inline-flex min-h-11 items-center text-[13px] text-stone underline underline-offset-4 hover:text-danger" onClick={() => cart.remove(artwork.slug)}>
                  Remove
                </button>
              </div>
            </div>
            <p className="col-start-2 text-[15px] font-medium tabular-nums sm:col-start-3 sm:text-right">{formatNaira(artwork.priceKobo * qty)}</p>
          </li>
        ))}
      </ul>

      <aside className="flex h-fit flex-col gap-5 border border-line bg-paper p-6 lg:sticky lg:top-28" aria-label="Order summary">
        <h2 className="text-2xl text-navy">Summary</h2>
        <dl className="flex flex-col gap-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-stone">Subtotal</dt>
            <dd className="tabular-nums">{formatNaira(subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-stone">Delivery</dt>
            <dd className="text-stone">Confirmed at checkout</dd>
          </div>
        </dl>
        <div className="flex justify-between border-t border-line pt-4">
          <span className="font-medium">Total before delivery</span>
          <span className="font-medium tabular-nums">{formatNaira(subtotal)}</span>
        </div>
        {purchasable.length > 0 ? (
          <Link href="/checkout" className={buttonClass("primary", "md", "w-full")}>
            Continue to checkout
          </Link>
        ) : (
          <p className="text-sm text-stone">Remove unavailable pieces to continue.</p>
        )}
        <Link href="/shop" className="text-center text-sm text-stone underline underline-offset-4 hover:text-navy">
          Continue shopping
        </Link>
      </aside>
    </div>
  );
}
