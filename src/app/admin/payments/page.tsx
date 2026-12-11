import { Suspense } from "react";
import { disconnectPaystack } from "@/app/actions/admin/payments";
import { ConfirmAction } from "@/components/admin/forms";
import { PaystackKeyForm } from "@/components/admin/payment-forms";
import { AdminHeader, Loading, Panel, Pill, dateTime } from "@/components/admin/ui";
import { requireOwner } from "@/lib/admin";
import { getPaymentStatus } from "@/lib/payment-settings";
import { site } from "@/lib/site";

export const metadata = { title: "Payments" };

async function Payments() {
  await requireOwner("/admin/payments");
  const s = await getPaymentStatus();
  const connected = s.source !== "none" && !s.unreadable;
  const webhook = `${site.url}/api/webhooks/paystack`;
  return (
    <>
      <Panel title="Paystack">
        <div className="flex flex-col gap-5 text-sm leading-6">
          <div className="flex flex-wrap items-center gap-3">
            {connected ? (
              <>
                <Pill tone={s.mode === "live" ? "good" : "warn"}>{s.mode === "live" ? "Connected · Live" : "Connected · Test mode"}</Pill>
                <span className="font-mono text-stone">{s.hint}</span>
                {s.updatedAt && <span className="text-stone">saved {dateTime(s.updatedAt)}</span>}
                {s.source === "environment" && <span className="text-stone">(set in Vercel by the developer)</span>}
              </>
            ) : s.unreadable ? (
              <Pill tone="bad">Please enter the key again</Pill>
            ) : (
              <Pill>Not connected</Pill>
            )}
          </div>
          <p className="text-stone">
            {connected
              ? s.mode === "live"
                ? "Checkout takes card, bank transfer and USSD payments, paid into your Paystack account."
                : "Test mode: checkout works with Paystack's test cards and no real money moves. Paste your live Secret Key when your Paystack account is approved."
              : "Until Paystack is connected, checkout asks customers to confirm their order on WhatsApp instead of paying online."}
          </p>
          <PaystackKeyForm connected={connected} />
          {s.source === "dashboard" && (
            <ConfirmAction action={disconnectPaystack} fields={{}} label="Disconnect Paystack" question="Disconnect Paystack? Customers won't be able to pay online until a key is added again." confirmLabel="Disconnect" />
          )}
        </div>
      </Panel>

      <Panel title="How to connect">
        <ol className="flex list-decimal flex-col gap-3 pl-5 text-sm leading-6">
          <li>
            Sign in at{" "}
            <a href="https://dashboard.paystack.com" target="_blank" rel="noopener noreferrer" className="text-gold-deep underline underline-offset-4">
              dashboard.paystack.com
            </a>
            . To take real payments, the business must be activated (Paystack asks for ID and bank details).
          </li>
          <li>
            Go to <strong className="font-medium">Settings → API Keys &amp; Webhooks</strong>. Copy the <strong className="font-medium">Secret Key</strong> (sk_live_… for real money, sk_test_… for trying it out) and paste it above.
          </li>
          <li>
            On the same Paystack page, set the <strong className="font-medium">Webhook URL</strong> to:
            <code className="mt-1 block w-fit rounded-md bg-ivory px-3 py-2 font-mono text-[13px] break-all ring-1 ring-line select-all">{webhook}</code>
            This lets Paystack confirm payments even if the customer closes the page.
          </li>
          <li>Place a small test order on the site to check that it all works.</li>
        </ol>
        <p className="mt-4 text-[13px] text-stone">Never send the Secret Key by WhatsApp or email. If you think it has leaked, generate a new one in Paystack and paste it here.</p>
      </Panel>
    </>
  );
}

export default function AdminPaymentsPage() {
  return (
    <>
      <AdminHeader title="Payments" description="Connect your Paystack account so customers can pay online. Only owners can see this page." />
      <Suspense fallback={<Loading />}>
        <Payments />
      </Suspense>
    </>
  );
}
