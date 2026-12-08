import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-24 text-center">
      <p className="text-eyebrow text-gold-deep uppercase">Page not found</p>
      <h1 className="text-4xl text-navy sm:text-5xl">This page isn&apos;t in the gallery</h1>
      <p className="max-w-[46ch] text-stone">The link may be old, or the piece may have moved. Try the collection instead.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/shop" className={buttonClass("primary")}>
          Explore the collection
        </Link>
        <Link href="/" className={buttonClass("outline")}>
          Go to home
        </Link>
      </div>
    </main>
  );
}
