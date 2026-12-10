"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/*
 * Homepage hero backdrop: "Sea Storm" from GetLayers (free layer, commercial licence, no attribution needed).
 * The still poster always renders (it is the fallback and paints first). The looping video is only mounted on
 * tablet/desktop, when the visitor has not asked for reduced motion and is not on Data Saver, so phones on
 * mobile data never download it. Source files: public/media/sea-storm.{mp4,webp} (re-encoded from the 4K master).
 */
const WIDE = "(min-width: 768px)";
const REDUCED = "(prefers-reduced-motion: reduce)";
// Wide screens crop the 4:3 clip top and bottom; bias low so the lit boat stays in frame below the beam.
const FRAMING = "object-cover object-[50%_45%] lg:object-[55%_70%]";

type NavigatorWithConnection = Navigator & { connection?: { saveData?: boolean } };

function subscribe(onChange: () => void) {
  const queries = [window.matchMedia(WIDE), window.matchMedia(REDUCED)];
  queries.forEach((q) => q.addEventListener("change", onChange));
  return () => queries.forEach((q) => q.removeEventListener("change", onChange));
}

function shouldPlayVideo() {
  const saveData = (navigator as NavigatorWithConnection).connection?.saveData === true;
  return window.matchMedia(WIDE).matches && !window.matchMedia(REDUCED).matches && !saveData;
}

export function HeroBackdrop() {
  // Server render and first paint: poster only.
  const playVideo = useSyncExternalStore(subscribe, shouldPlayVideo, () => false);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <Image src="/media/sea-storm.webp" alt="" fill loading="eager" sizes="100vw" className={FRAMING} />
      {playVideo && <BackdropVideo />}
      {/* Navy wash: strongest behind the headline (left), lighter over the beam, then a bottom fade into the page. */}
      <div className="absolute inset-0 bg-linear-to-r from-navy/90 via-navy/55 to-navy/40" />
      <div className="absolute inset-x-0 bottom-0 h-1/4 bg-linear-to-t from-navy/70 to-transparent" />
    </div>
  );
}

function BackdropVideo() {
  const [ready, setReady] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);

  // Some browsers ignore the autoplay attribute on an element mounted after hydration; nudge it.
  useEffect(() => {
    ref.current?.play().catch(() => {});
  }, []);

  return (
    <video
      ref={ref}
      className={`absolute inset-0 h-full w-full ${FRAMING} transition-opacity duration-1000 ease-gallery ${ready ? "opacity-100" : "opacity-0"}`}
      src="/media/sea-storm.mp4"
      poster="/media/sea-storm.webp"
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      onCanPlay={() => setReady(true)}
    />
  );
}
