import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { supabasePublishableKey, supabaseUrl } from "@/lib/env";

/**
 * Supabase client acting as the signed-in visitor (RLS applies).
 * Create a new one per request. Reading cookies makes the caller dynamic,
 * so components using it must sit inside <Suspense>.
 */
export async function createClient() {
  const cookieStore = await cookies();
  // Per-user data is never part of a prefetch; Supabase also reads the clock (token expiry).
  await connection();
  return createServerClient(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(toSet) {
        try {
          toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // The proxy refreshes the session, so this is safe to ignore.
        }
      },
    },
  });
}
