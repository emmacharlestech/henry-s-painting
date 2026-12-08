"use client";

import { useEffect } from "react";
import { useCart } from "@/lib/cart-store";

/** Empties the browser cart once the server has verified payment. */
export function ClearPurchasedCart() {
  const { clear } = useCart();
  useEffect(() => {
    clear();
  }, [clear]);
  return null;
}
