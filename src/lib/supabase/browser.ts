"use client";

import { createBrowserClient } from "@supabase/ssr";
import { supabasePublishableKey, supabaseUrl } from "@/lib/env";

/** Browser client. Used only for direct uploads with one-time signed upload tokens. */
export function createClient() {
  return createBrowserClient(supabaseUrl, supabasePublishableKey);
}
