"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { cn } from "@/lib/format";

const groups: { title: string; items: { href: string; label: string; owner?: boolean }[] }[] = [
  { title: "", items: [{ href: "/admin", label: "Overview" }, { href: "/admin/account", label: "My account" }] },
  {
    title: "Sales",
    items: [
      { href: "/admin/orders", label: "Orders" },
      { href: "/admin/commissions", label: "Commissions" },
      { href: "/admin/customers", label: "Customers" },
    ],
  },
  {
    title: "Catalogue",
    items: [
      { href: "/admin/artworks", label: "Artworks" },
      { href: "/admin/categories", label: "Categories" },
    ],
  },
  {
    title: "Studio",
    items: [
      { href: "/admin/lessons", label: "Lessons" },
      { href: "/admin/enquiries", label: "Enquiries" },
    ],
  },
  {
    title: "Website",
    items: [
      { href: "/admin/content", label: "Page text" },
      { href: "/admin/write-ups", label: "Write-ups" },
      { href: "/admin/photos", label: "Site photos" },
      { href: "/admin/settings", label: "Settings & delivery" },
      { href: "/admin/payments", label: "Payments", owner: true },
      { href: "/admin/team", label: "Team", owner: true },
    ],
  },
];

export function AdminNav({ isOwner }: { isOwner: boolean }) {
  return (
    <Suspense fallback={<Nav pathname="" isOwner={isOwner} />}>
      <NavWithPath isOwner={isOwner} />
    </Suspense>
  );
}

function NavWithPath({ isOwner }: { isOwner: boolean }) {
  return <Nav pathname={usePathname()} isOwner={isOwner} />;
}

function Nav({ pathname, isOwner }: { pathname: string; isOwner: boolean }) {
  const [open, setOpen] = useState(false);
  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`));
  const current = groups.flatMap((g) => g.items).find((i) => active(i.href))?.label ?? "Menu";

  return (
    <nav aria-label="Admin" className="on-navy text-ivory">
      <button type="button" className="flex w-full items-center justify-between px-4 py-3 text-sm lg:hidden" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span>{current}</span>
        <span aria-hidden="true">{open ? "▴" : "▾"}</span>
      </button>
      <div className={cn("flex-col gap-6 px-4 pb-6 lg:flex lg:pt-2", open ? "flex" : "hidden")}>
        {groups.map((g) => (
          <div key={g.title || "top"} className="flex flex-col gap-1">
            {g.title && <p className="px-3 pb-1 text-[11px] tracking-[0.16em] text-gold uppercase">{g.title}</p>}
            {g.items
              .filter((i) => !i.owner || isOwner)
              .map((i) => (
                <Link
                  key={i.href}
                  href={i.href}
                  onClick={() => setOpen(false)}
                  aria-current={active(i.href) ? "page" : undefined}
                  className={cn("rounded-frame px-3 py-2 text-sm transition-colors", active(i.href) ? "bg-ivory/10 text-ivory" : "text-ivory/70 hover:bg-ivory/5 hover:text-ivory")}
                >
                  {i.label}
                </Link>
              ))}
          </div>
        ))}
      </div>
    </nav>
  );
}
