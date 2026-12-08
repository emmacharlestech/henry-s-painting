import Link from "next/link";
import { cn } from "@/lib/format";

export function AdminHeader({ title, description, actions, back }: { title: string; description?: string; actions?: React.ReactNode; back?: { href: string; label: string } }) {
  return (
    <header className="flex flex-col gap-3 border-b border-line pb-6">
      {back && (
        <Link href={back.href} className="text-[13px] text-stone hover:text-navy">
          ← {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl text-navy">{title}</h1>
          {description && <p className="max-w-[70ch] text-sm text-stone">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  );
}

export function Panel({ title, children, className, actions }: { title?: string; children: React.ReactNode; className?: string; actions?: React.ReactNode }) {
  return (
    <section className={cn("flex flex-col gap-4 border border-line bg-paper p-5 sm:p-6", className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {title && <h2 className="font-serif text-xl text-navy">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint, href, tone }: { label: string; value: string | number; hint?: string; href?: string; tone?: "attention" }) {
  const body = (
    <>
      <span className="text-[13px] text-stone">{label}</span>
      <span className={cn("font-serif text-3xl tabular-nums", tone === "attention" ? "text-danger" : "text-navy")}>{value}</span>
      {hint && <span className="text-[12px] text-stone">{hint}</span>}
    </>
  );
  const cls = "flex flex-col gap-1 border border-line bg-paper p-5";
  return href ? (
    <Link href={href} className={cn(cls, "hover:border-navy")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/** Table that scrolls sideways inside its own box on small screens. */
export function Table({ head, children, empty }: { head: string[]; children: React.ReactNode; empty?: string }) {
  return (
    <div className="overflow-x-auto border border-line bg-paper">
      <table className="w-full min-w-[40rem] text-left text-sm">
        <thead className="border-b border-line bg-ivory text-[12px] tracking-wide text-stone uppercase">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="px-4 py-3 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
      {empty && <p className="px-4 py-10 text-center text-stone">{empty}</p>}
    </div>
  );
}

export function Td({ children, className }: { children: React.ReactNode; className?: string }) {
  return <td className={cn("px-4 py-3 align-top", className)}>{children}</td>;
}

export function Pill({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "good" | "warn" | "bad" | "info" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-medium whitespace-nowrap",
        tone === "good" && "bg-success/10 text-success",
        tone === "warn" && "bg-warning/10 text-warning",
        tone === "bad" && "bg-danger/10 text-danger",
        tone === "info" && "bg-navy/10 text-navy",
        tone === "neutral" && "bg-line text-charcoal",
      )}
    >
      {children}
    </span>
  );
}

export function FilterLinks({ base, current, options }: { base: string; current: string; options: { value: string; label: string; count?: number }[] }) {
  return (
    <nav aria-label="Filter" className="flex flex-wrap gap-2">
      {options.map((o) => {
        const href = o.value ? `${base}?status=${o.value}` : base;
        const on = current === o.value;
        return (
          <Link key={o.value || "all"} href={href} aria-current={on ? "page" : undefined} className={cn("rounded-full border px-3 py-1 text-[13px]", on ? "border-navy bg-navy text-ivory" : "border-line text-charcoal hover:border-navy")}>
            {o.label}
            {o.count != null && <span className="ml-1.5 tabular-nums opacity-70">{o.count}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export const dateTime = (iso: string) =>
  new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" }).format(new Date(iso));

export function Loading() {
  return <div aria-label="Loading" className="h-64 animate-pulse border border-line bg-line/40" />;
}
