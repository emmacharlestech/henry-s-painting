"use client";

import { useSyncExternalStore } from "react";

/**
 * Browser cart. Stores only artwork slugs and quantities, never prices:
 * prices are always looked up from the catalogue (and re-checked on the server at checkout).
 */
export interface CartLine {
  slug: string;
  qty: number;
}

const KEY = "henrys-art-cart";
const EMPTY: CartLine[] = [];
const listeners = new Set<() => void>();
let cache: CartLine[] | null = null;

function read(): CartLine[] {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    cache = Array.isArray(parsed)
      ? parsed.filter(
          (l): l is CartLine =>
            typeof l?.slug === "string" && Number.isInteger(l?.qty) && l.qty > 0,
        )
      : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(lines: CartLine[]) {
  cache = lines;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    /* storage blocked: cart still works for this visit */
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useCart() {
  const lines = useSyncExternalStore(subscribe, read, () => EMPTY);

  return {
    lines,
    count: lines.reduce((n, l) => n + l.qty, 0),
    add: addToCart,
    setQty: setCartQty,
    remove: removeFromCart,
    clear: clearCart,
    has(slug: string) {
      return lines.some((l) => l.slug === slug);
    },
  };
}

// Module-level actions so their identity is stable across renders (safe in effect deps).
function addToCart(slug: string, max: number) {
  const current = read();
  const existing = current.find((l) => l.slug === slug);
  if (existing) {
    write(current.map((l) => (l.slug === slug ? { ...l, qty: Math.min(l.qty + 1, max) } : l)));
  } else {
    write([...current, { slug, qty: 1 }]);
  }
}

function setCartQty(slug: string, qty: number, max: number) {
  const next = Math.max(1, Math.min(qty, max));
  write(read().map((l) => (l.slug === slug ? { ...l, qty: next } : l)));
}

function removeFromCart(slug: string) {
  write(read().filter((l) => l.slug !== slug));
}

function clearCart() {
  write([]);
}
