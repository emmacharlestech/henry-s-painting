import { Suspense } from "react";
import { NewPost, PostItem } from "@/components/admin/content-editors";
import { AdminHeader, Loading, Panel } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { CONTENT_KEYS, POST_SECTIONS, type Post, type PostSection } from "@/lib/site-sections";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Write-ups" };

async function WriteUps() {
  await requireAdmin("/admin/write-ups");
  const db = await createClient();
  const { data } = await db.from("site_content").select("value").eq("key", CONTENT_KEYS.posts).maybeSingle();
  const posts = (Array.isArray(data?.value) ? data.value : []) as Post[];
  return (
    <>
      <NewPost />
      {(Object.entries(POST_SECTIONS) as [PostSection, (typeof POST_SECTIONS)[PostSection]][]).map(([key, s]) => {
        const list = posts.filter((p) => p.section === key);
        return (
          <Panel
            key={key}
            title={s.label}
            actions={
              <a href={s.page} target="_blank" rel="noopener noreferrer" className="text-sm text-gold-deep underline underline-offset-4">
                View page
              </a>
            }
          >
            {list.length ? (
              <ul className="flex flex-col gap-3">
                {list.map((p, i) => (
                  <PostItem
                    key={p.id}
                    first={i === 0}
                    last={i === list.length - 1}
                    post={{ id: p.id, section: p.section, title: p.title, body: p.body ?? "", image: p.image, linkLabel: p.link?.label ?? "", linkHref: p.link?.href ?? "", published: p.published }}
                  />
                ))}
              </ul>
            ) : (
              <p className="text-sm text-stone">No write-ups here yet.</p>
            )}
          </Panel>
        );
      })}
    </>
  );
}

export default function AdminWriteUpsPage() {
  return (
    <>
      <AdminHeader title="Write-ups" description="Add news, stories or notices to a section of the site, with an optional photo and button. Edit, reorder or remove them at any time." />
      <Suspense fallback={<Loading />}>
        <WriteUps />
      </Suspense>
    </>
  );
}
