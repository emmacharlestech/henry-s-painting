import { cn } from "@/lib/format";

type Variant = "primary" | "outline" | "gold" | "outline-light" | "text";
type Size = "md" | "sm";

const base =
  "inline-flex items-center justify-center gap-2 rounded-frame font-medium tracking-wide transition-colors duration-200 ease-gallery disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-navy text-ivory hover:bg-navy-soft",
  outline: "border border-navy/80 text-navy hover:bg-navy hover:text-ivory",
  gold: "bg-gold text-navy hover:bg-ivory",
  "outline-light": "border border-gold/60 text-ivory hover:border-ivory hover:bg-ivory/5",
  text: "text-navy underline decoration-gold-deep/60 underline-offset-[6px] hover:decoration-navy",
};

const sizes: Record<Size, string> = {
  md: "h-11 px-6 text-sm",
  sm: "h-9 px-4 text-[13px]",
};

/** Shared button styling for <button>, <a> and <Link>, so every CTA looks the same. */
export function buttonClass(variant: Variant = "primary", size: Size = "md", extra?: string) {
  return cn(base, variants[variant], variant === "text" ? "h-auto px-0" : sizes[size], extra);
}
