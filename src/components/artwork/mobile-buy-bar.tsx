"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/lib/cart-store";
import { buttonClass } from "@/components/ui/button";
import { CheckIcon } from "@/components/ui/icons";
import type { ArtworkStatus } from "@/lib/types";

/**
 * Phones/tablets: once the main purchase panel (#buy-panel) scrolls out of view, a bar with the price and
 * "Add to cart" slides up from the bottom so buying never needs a scroll back up. Hidden on desktop, where
 * the purchase panel is already sticky beside the image.
 */
export function MobileBuyBar({ slug, title, price, status, stock }: { slug: string; title: string; price: string; status: ArtworkStatus; stock: number }) {
  const cart = useCart();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const panel = document.getElementById("buy-panel");
    if (!panel) return;
    // Show only once the panel has scrolled up past the top, not while it is still below the fold.
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(panel);
    return () => io.disconnect();
  }, []);

  if (status !== "available") return null;
  const inCart = cart.has(slug) && stock <= 1;

  return (
    <>
      {/* Room at the end of the page so the bar never covers the footer's last line. */}
      <div aria-hidden="true" className="h-20 lg:hidden" />
      <div
        className={`fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 shadow-[0_-12px_30px_-20px_rgba(17,29,45,0.45)] backdrop-blur transition-transform duration-300 ease-gallery lg:hidden ${show ? "translate-y-0" : "pointer-events-none translate-y-full"}`}
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        aria-hidden={!show}
        inert={!show}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-[13px] text-stone">{title}</span>
            <span className="font-medium text-charcoal tabular-nums">{price}</span>
          </div>
          {inCart ? (
            <Link href="/cart" className={buttonClass("primary", "md", "shrink-0")}>
              <CheckIcon size={18} /> View cart
            </Link>
          ) : (
            <button type="button" className={buttonClass("primary", "md", "shrink-0")} onClick={() => cart.add(slug, stock)}>
              Add to cart
            </button>
          )}
        </div>
      </div>
    </>
  );
}
