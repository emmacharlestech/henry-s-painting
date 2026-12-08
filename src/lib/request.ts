import "server-only";
import { headers } from "next/headers";
import { createAdminClient } from "./supabase/admin";

/** Best-effort client IP for rate limiting (Vercel sets x-forwarded-for). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/**
 * Database-backed rate limit shared across server instances.
 * Returns false when the caller has made too many requests in the window.
 */
export async function withinRateLimit(scope: string, max: number, windowSeconds: number): Promise<boolean> {
  const ip = await clientIp();
  const { data, error } = await createAdminClient().rpc("check_rate_limit", {
    p_key: `${scope}:${ip}`,
    p_max: max,
    p_window_seconds: windowSeconds,
  });
  if (error) {
    // Fail open on limiter errors so a database hiccup does not block genuine customers.
    console.error("rate limit check failed", error.message);
    return true;
  }
  return data === true;
}
