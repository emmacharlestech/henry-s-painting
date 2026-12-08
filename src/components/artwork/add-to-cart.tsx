"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/lib/cart-store";
import { buttonClass } from "@/components/ui/button";
import { CheckIcon } from "@/components/ui/icons";
import type { ArtworkStatus } from "@/lib/types";

export function AddToCart({ slug, status, stock }: { slug: string; status: ArtworkStatus; stock: number }) {
  const cart = useCart();
  const [justAdded, setJustAdded] = useState(false);
  const inCart = cart.has(slug);

  if (status === "sold") {
    return (
      <p className="text-sm text-stone">
        This piece has been sold. Henry can create something similar as a commission.
      </p>
    );
  }
  if (status === "reserved") {
    return <p className="text-sm text-stone">This piece is reserved while another buyer completes payment. Check back shortly.</p>;
  }

  if (inCart && stock <= 1) {
    return (
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link href="/cart" className={buttonClass("primary", "md", "w-full sm:w-auto")}>
          <CheckIcon size={18} /> In your cart · View cart
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        className={buttonClass("primary", "md", "w-full sm:w-auto")}
        onClick={() => {
          cart.add(slug, stock);
          setJustAdded(true);
        }}
      >
        Add to cart
      </button>
      <p role="status" className="min-h-5 text-[13px] text-success">
        {justAdded && (
          <>
            Added to your cart.{" "}
            <Link href="/cart" className="underline underline-offset-4">
              View cart
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
