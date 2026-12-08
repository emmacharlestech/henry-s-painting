import { cn } from "@/lib/format";

const labels: Record<string, string> = {
  pending_payment: "Awaiting payment",
  paid: "Paid",
  processing: "Being prepared",
  ready: "Ready",
  shipped: "On its way",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
  new: "Received",
  reviewing: "Under review",
  quoted: "Quote sent",
  accepted: "Accepted",
  in_progress: "In progress",
  completed: "Completed",
  declined: "Declined",
};

const tone: Record<string, string> = {
  paid: "text-success", delivered: "text-success", completed: "text-success", accepted: "text-success",
  pending_payment: "text-warning", quoted: "text-warning",
  cancelled: "text-stone", refunded: "text-stone", declined: "text-stone",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[13px] font-medium", tone[status] ?? "text-navy")}>
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {labels[status] ?? status}
    </span>
  );
}

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" }).format(new Date(iso));
