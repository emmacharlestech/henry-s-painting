import type { Metadata } from "next";
import Link from "next/link";
import { markAllNotificationsRead } from "@/app/actions/account";
import { AccountPage } from "@/components/account/account-page";
import { formatDate } from "@/components/account/status";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/primitives";
import { requireUser } from "@/lib/auth";
import { cn } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Notifications", robots: { index: false } };

async function Notifications() {
  const user = await requireUser("/account/notifications");
  const supabase = await createClient();
  const { data } = await supabase.from("notifications").select("id, title, body, link, read_at, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50);
  if (!data?.length) {
    return <EmptyState title="No notifications" body="Updates about your orders and commissions will appear here." />;
  }
  const unread = data.some((n) => !n.read_at);
  return (
    <div className="flex flex-col gap-6">
      {unread && (
        <form action={markAllNotificationsRead}>
          <button type="submit" className={buttonClass("outline", "sm")}>
            Mark all as read
          </button>
        </form>
      )}
      <ul className="flex flex-col border-t border-line">
        {data.map((n) => (
          <li key={n.id} className={cn("flex flex-col gap-1 border-b border-line py-5", !n.read_at && "border-l-2 border-l-gold-deep pl-4")}>
            <p className="font-medium text-charcoal">
              {n.link ? (
                <Link href={n.link} className="hover:underline">
                  {n.title}
                </Link>
              ) : (
                n.title
              )}
              {!n.read_at && <span className="sr-only"> (unread)</span>}
            </p>
            {n.body && <p className="text-sm text-stone">{n.body}</p>}
            <p className="text-[13px] text-stone">{formatDate(n.created_at)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <AccountPage>
      <Notifications />
    </AccountPage>
  );
}
