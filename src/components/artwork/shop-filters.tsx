"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import type { Category } from "@/lib/types";
import { buttonClass } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/fields";
import { SearchIcon } from "@/components/ui/icons";

/**
 * Shop filters live in the URL (?q=&category=&min=&max=&available=&sort=)
 * so results can be bookmarked, shared and indexed.
 */
export function ShopFilters({ categories, resultCount }: { categories: Category[]; resultCount: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");
  // Phones: category, price and sort fold behind a "Filters" button so the artworks start higher up.
  const [open, setOpen] = useState(false);
  const refineCount = ["category", "min", "max", "sort"].filter((k) => params.get(k)).length;

  function update(changes: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    const qs = next.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  const active = ["q", "category", "min", "max", "available"].some((k) => params.get(k));

  return (
    <div className="flex flex-col gap-5" aria-busy={pending}>
      <form
        id="search"
        role="search"
        className="relative"
        onSubmit={(e) => {
          e.preventDefault();
          update({ q: q.trim() || null });
        }}
      >
        <label htmlFor="shop-q" className="sr-only">
          Search artworks
        </label>
        <Input
          id="shop-q"
          type="search"
          placeholder="Search by title, medium or subject"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="pr-12"
        />
        <button type="submit" aria-label="Search" className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-navy">
          <SearchIcon size={18} />
        </button>
      </form>

      <button
        type="button"
        className={buttonClass("outline", "md", "w-full justify-between md:hidden")}
        aria-expanded={open}
        aria-controls="shop-refine"
        onClick={() => setOpen((o) => !o)}
      >
        <span>
          Filters &amp; sort{refineCount > 0 && <span className="ml-2 rounded-full bg-navy px-2 py-0.5 text-[12px] text-ivory tabular-nums">{refineCount}</span>}
        </span>
        <span aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`}>
          ▾
        </span>
      </button>

      <div id="shop-refine" className={`${open ? "grid" : "hidden"} grid-cols-2 gap-3 md:grid md:grid-cols-[1.2fr_0.8fr_0.8fr_1fr]`}>
        <div className="col-span-2 flex flex-col gap-1.5 md:col-span-1">
          <label htmlFor="shop-category" className="text-[13px] font-medium">
            Category
          </label>
          <Select id="shop-category" value={params.get("category") ?? ""} onChange={(e) => update({ category: e.target.value || null })}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="shop-min" className="text-[13px] font-medium">
            Min price (₦)
          </label>
          <Input
            key={`min-${params.get("min") ?? ""}`}
            id="shop-min"
            inputMode="numeric"
            placeholder="0"
            defaultValue={params.get("min") ?? ""}
            onBlur={(e) => update({ min: e.target.value.replace(/\D/g, "") || null })}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="shop-max" className="text-[13px] font-medium">
            Max price (₦)
          </label>
          <Input
            key={`max-${params.get("max") ?? ""}`}
            id="shop-max"
            inputMode="numeric"
            placeholder="Any"
            defaultValue={params.get("max") ?? ""}
            onBlur={(e) => update({ max: e.target.value.replace(/\D/g, "") || null })}
          />
        </div>
        <div className="col-span-2 flex flex-col gap-1.5 md:col-span-1">
          <label htmlFor="shop-sort" className="text-[13px] font-medium">
            Sort by
          </label>
          <Select id="shop-sort" value={params.get("sort") ?? "newest"} onChange={(e) => update({ sort: e.target.value === "newest" ? null : e.target.value })}>
            <option value="newest">Newest first</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="h-5 w-5 accent-navy"
            checked={params.get("available") === "1"}
            onChange={(e) => update({ available: e.target.checked ? "1" : null })}
          />
          Available works only
        </label>
        <div className="flex items-center gap-4">
          <p className="text-sm text-stone tabular-nums" aria-live="polite">
            {pending ? "Updating…" : `${resultCount} ${resultCount === 1 ? "artwork" : "artworks"}`}
          </p>
          {active && (
            <button
              type="button"
              className={buttonClass("text", "sm", "text-sm")}
              onClick={() => {
                setQ("");
                startTransition(() => router.replace(pathname, { scroll: false }));
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
