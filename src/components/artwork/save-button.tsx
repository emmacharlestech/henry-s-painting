"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toggleSavedArtwork } from "@/app/actions/account";
import { cn } from "@/lib/format";

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
      <path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" strokeLinejoin="round" />
    </svg>
  );
}

/** Save for later. Signed-out visitors are sent to sign in and brought back. */
export function SaveButton({ slug }: { slug: string }) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    fetch("/api/saved")
      .then((r) => r.json())
      .then((b: { slugs: string[] }) => !cancelled && setSaved(b.slugs.includes(slug)))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [slug]);

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        aria-pressed={saved}
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setError(false);
            const res = await toggleSavedArtwork(slug);
            if (res.ok) setSaved(res.saved);
            else if (res.reason === "signin") router.push(`/login?next=${encodeURIComponent(`/artwork/${slug}`)}`);
            else setError(true);
          })
        }
        className={cn("inline-flex items-center gap-2 text-sm transition-colors", saved ? "text-gold-deep" : "text-navy hover:text-gold-deep")}
      >
        <HeartIcon filled={saved} /> {saved ? "Saved" : "Save for later"}
      </button>
      {error && (
        <span role="alert" className="text-[13px] text-danger">
          Couldn&apos;t save. Try again.
        </span>
      )}
    </div>
  );
}
