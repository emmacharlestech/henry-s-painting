import { Suspense } from "react";
import { ServiceForm, TestimonialsEditor, TextContentForm } from "@/components/admin/settings-forms";
import { AdminHeader, Loading, Panel } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { DEFAULT_ABOUT, DEFAULT_HOME_INTRO } from "@/lib/content";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Content" };

async function Content() {
  await requireAdmin("/admin/content");
  const db = await createClient();
  const [{ data: rows }, { data: services }] = await Promise.all([db.from("site_content").select("key, value"), db.from("services").select("*").order("sort_order")]);
  const get = (k: string) => rows?.find((r) => r.key === k)?.value;
  const testimonials = (Array.isArray(get("testimonials")) ? get("testimonials") : []) as { quote: string; name: string; context?: string }[];
  return (
    <>
      <Panel title="Homepage introduction">
        <TextContentForm contentKey="home.intro" value={(get("home.intro") as string) ?? ""} rows={3} placeholder={DEFAULT_HOME_INTRO} help="The paragraph under the main headline. Leave empty to use the default text shown in grey." />
      </Panel>
      <Panel title="About Henry">
        <TextContentForm contentKey="about.body" value={(get("about.body") as string) ?? ""} rows={10} placeholder={DEFAULT_ABOUT.join("\n\n")} help="Henry's story. Separate paragraphs with a blank line. Leave empty to use the default text shown in grey." />
      </Panel>
      <Panel title="Testimonials">
        <TestimonialsEditor initial={testimonials.map((t) => ({ quote: t.quote, name: t.name, context: t.context ?? "" }))} />
      </Panel>
      <Panel title="Services">
        <div className="flex flex-col gap-4">
          {(services ?? []).map((s) => (
            <ServiceForm key={s.id} s={{ id: s.id, name: s.name, summary: s.summary, details: s.details ?? [], cta_label: s.cta_label, cta_href: s.cta_href, is_published: s.is_published }} />
          ))}
        </div>
      </Panel>
    </>
  );
}

export default function AdminContentPage() {
  return (
    <>
      <AdminHeader title="Website content" description="Edit the words on the homepage, About page, testimonials and services. Changes appear on the site straight away." />
      <Suspense fallback={<Loading />}>
        <Content />
      </Suspense>
    </>
  );
}
