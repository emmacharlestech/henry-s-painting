import { Suspense } from "react";
import { ServiceForm, TestimonialsEditor, TextContentForm } from "@/components/admin/settings-forms";
import { SectionTextForm } from "@/components/admin/content-editors";
import { AdminHeader, Loading, Panel } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { DEFAULT_ABOUT, DEFAULT_HOME_INTRO } from "@/lib/content";
import { CONTENT_KEYS, TEXT_SLOTS, type TextOverride, type TextSlot } from "@/lib/site-sections";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Page text" };

async function Content() {
  await requireAdmin("/admin/content");
  const db = await createClient();
  const [{ data: rows }, { data: services }] = await Promise.all([db.from("site_content").select("key, value"), db.from("services").select("*").order("sort_order")]);
  const get = (k: string) => rows?.find((r) => r.key === k)?.value;
  const texts = (get(CONTENT_KEYS.texts) ?? {}) as Record<string, TextOverride>;
  const testimonials = (Array.isArray(get("testimonials")) ? get("testimonials") : []) as { quote: string; name: string; context?: string }[];
  return (
    <>
      <Panel title="Homepage introduction">
        <TextContentForm contentKey="home.intro" value={(get("home.intro") as string) ?? ""} rows={3} placeholder={DEFAULT_HOME_INTRO} help="The paragraph under the main headline. Leave empty to use the default text shown in grey." />
      </Panel>
      <Panel title="About Henry">
        <TextContentForm contentKey="about.body" value={(get("about.body") as string) ?? ""} rows={10} placeholder={DEFAULT_ABOUT.join("\n\n")} help="Henry's story. Separate paragraphs with a blank line. Leave empty to use the default text shown in grey." />
      </Panel>
      <Panel title="Section headings and text">
        <div className="grid gap-4 xl:grid-cols-2">
          {Object.entries(TEXT_SLOTS).map(([slot, d]: [string, TextSlot]) => (
            <SectionTextForm
              key={slot}
              t={{ slot, label: d.label, page: d.page, defaultTitle: d.title, defaultBody: d.body, title: texts[slot]?.title ?? "", body: texts[slot]?.body ?? "", hidden: Boolean(texts[slot]?.hidden) }}
            />
          ))}
        </div>
      </Panel>
      <Panel title="Testimonials">
        <TestimonialsEditor initial={testimonials.map((t) => ({ quote: t.quote, name: t.name, context: t.context ?? "" }))} />
      </Panel>
      <Panel title="Services">
        <div className="flex flex-col gap-4">
          {(services ?? []).map((s) => (
            <ServiceForm key={s.id} s={{ id: s.id, name: s.name, summary: s.summary, details: s.details ?? [], cta_label: s.cta_label, cta_href: s.cta_href, is_published: s.is_published }} />
          ))}
          <h3 className="mt-2 font-serif text-lg text-navy">Add a service</h3>
          <ServiceForm s={{ name: "", summary: "", details: [], cta_label: "Ask about this", cta_href: "/contact", is_published: true }} />
        </div>
      </Panel>
    </>
  );
}

export default function AdminContentPage() {
  return (
    <>
      <AdminHeader title="Page text" description="Edit the words on each page, testimonials and services. Changes appear on the site straight away. To add news or stories, use Write-ups." />
      <Suspense fallback={<Loading />}>
        <Content />
      </Suspense>
    </>
  );
}
