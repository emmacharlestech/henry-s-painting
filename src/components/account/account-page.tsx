import { Suspense } from "react";
import { backendEnabled } from "@/lib/env";
import { AccountsUnavailable } from "./accounts-unavailable";

/** Wraps account content: request-time user data streams in behind Suspense. */
export function AccountPage({ children }: { children: React.ReactNode }) {
  if (!backendEnabled) return <AccountsUnavailable />;
  return <Suspense fallback={<div aria-label="Loading" className="h-64 animate-pulse bg-line/50" />}>{children}</Suspense>;
}
