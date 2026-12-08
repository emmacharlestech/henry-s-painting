import { Container, PageHeader } from "@/components/ui/primitives";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <>
      <PageHeader title={title} crumbs={[{ label: title }]} />
      <Container className="py-12 sm:py-16">
        <div className="flex max-w-[68ch] flex-col gap-6">
          <p className="border-l-2 border-gold-deep bg-paper px-4 py-3 text-[13px] leading-6 text-stone">
            <strong className="font-medium text-charcoal">Draft for review.</strong> This page will be finalised with Henry&apos;s
            Art&apos;s own policies before online payments go live. Last updated {updated}.
          </p>
          <div className="flex flex-col gap-5 leading-7 text-charcoal [&_h2]:mt-6 [&_h2]:text-2xl [&_h2]:text-navy [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5">
            {children}
          </div>
        </div>
      </Container>
    </>
  );
}
