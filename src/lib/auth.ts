import "server-only";
import { redirect } from "next/navigation";
import { backendEnabled } from "./env";
import { createClient } from "./supabase/server";

export interface SessionUser {
  id: string;
  email: string;
}

/**
 * Data Access Layer for the current user. Verifies the JWT (getClaims) instead of
 * trusting the cookie. Reads cookies, so callers must render inside <Suspense>.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  if (!backendEnabled) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  return { id: claims.sub, email: typeof claims.email === "string" ? claims.email : "" };
}

export async function requireUser(next = "/account"): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}
