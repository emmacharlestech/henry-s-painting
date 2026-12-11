"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { useCart } from "@/lib/cart-store";
import { cn } from "@/lib/format";
import { site, whatsappLink } from "@/lib/site";
import { BagIcon, CloseIcon, MenuIcon, SearchIcon, UserIcon, WhatsAppIcon } from "@/components/ui/icons";

export const mainNav = [
  { label: "Shop", href: "/shop" },
  { label: "Collections", href: "/collections" },
  { label: "Commission", href: "/commission" },
  { label: "Services", href: "/services" },
  { label: "Lessons", href: "/lessons" },
  { label: "About", href: "/about" },
];

type HeaderProps = { accountsEnabled?: boolean };

/**
 * The active-link highlight needs the URL, which on some routes is only known at request time.
 * Rendering the header without it first (Suspense fallback) keeps those pages prerenderable.
 */
export function SiteHeader(props: HeaderProps) {
  return (
    <Suspense fallback={<HeaderInner {...props} pathname="" />}>
      <HeaderWithPath {...props} />
    </Suspense>
  );
}

function HeaderWithPath(props: HeaderProps) {
  return <HeaderInner {...props} pathname={usePathname()} />;
}

function HeaderInner({ accountsEnabled = false, pathname }: HeaderProps & { pathname: string }) {
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Close the drawer with Escape and lock page scroll while it is open.
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="on-navy sticky top-0 z-40 border-b border-gold/30 bg-navy/95 text-ivory backdrop-blur supports-[backdrop-filter]:bg-navy/90">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:h-20 lg:px-10">
        <Link href="/" className="flex flex-col leading-none" aria-label={`${site.name}, home`}>
          <span className="font-serif text-[1.375rem] tracking-[0.06em] text-ivory uppercase lg:text-2xl">{site.name}</span>
          <span className="mt-1 hidden text-[10px] tracking-[0.24em] text-gold uppercase sm:block">Studio &amp; Gallery · Awka</span>
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-8">
            {mainNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={cn(
                    "relative py-2 text-sm text-ivory/75 transition-colors hover:text-ivory",
                    "after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-gold after:transition-transform after:duration-300",
                    "hover:after:scale-x-100 aria-[current=page]:text-gold aria-[current=page]:after:scale-x-100",
                  )}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1">
          <Link href="/shop#search" className="hidden h-11 w-11 items-center justify-center text-ivory hover:text-gold sm:inline-flex" aria-label="Search artworks">
            <SearchIcon />
          </Link>
          {accountsEnabled && (
            <Link href="/account" className="inline-flex h-11 w-11 items-center justify-center text-ivory hover:text-gold" aria-label="Your account">
              <UserIcon />
            </Link>
          )}
          <Link href="/cart" className="relative inline-flex h-11 w-11 items-center justify-center text-ivory hover:text-gold" aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}>
            <BagIcon />
            {count > 0 && (
              <span className="absolute top-1 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-semibold text-navy tabular-nums">
                {count}
              </span>
            )}
          </Link>
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center text-ivory lg:hidden"
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen(true)}
          >
            <MenuIcon />
          </button>
        </div>
      </div>

      {open && (
        <div id="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu" className="on-navy fixed inset-0 z-50 flex flex-col bg-navy text-ivory lg:hidden">
          <div className="flex h-16 items-center justify-between px-4 sm:px-6">
            <span className="font-serif text-[1.375rem] tracking-[0.06em] uppercase">{site.name}</span>
            <button ref={closeRef} type="button" className="inline-flex h-11 w-11 items-center justify-center" aria-label="Close menu" onClick={() => setOpen(false)}>
              <CloseIcon />
            </button>
          </div>
          <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-4 pt-6 sm:px-6">
            <ul className="flex flex-col">
              {[...mainNav, { label: "Contact", href: "/contact" }].map((item) => (
                <li key={item.href} className="border-b border-ivory/10">
                  <Link href={item.href} onClick={() => setOpen(false)} className="flex py-4 font-serif text-2xl" aria-current={isActive(item.href) ? "page" : undefined}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="px-4 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6">
            <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="flex h-12 items-center justify-center gap-2 rounded-frame bg-gold text-sm font-medium text-navy">
              <WhatsAppIcon size={18} /> Message on WhatsApp
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
