import { Suspense } from "react";
import { AddTeamMemberForm, RemoveTeamMember } from "@/components/admin/settings-forms";
import { AdminHeader, Loading, Panel, Pill, Table, Td } from "@/components/admin/ui";
import { requireOwner } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Team" };

async function Team() {
  const me = await requireOwner();
  const db = await createClient();
  const { data: team } = await db.from("profiles").select("id, full_name, role").in("role", ["admin", "owner"]).order("role", { ascending: false });
  const { data: users } = await createAdminClient().auth.admin.listUsers({ perPage: 1000 });
  const emailOf = new Map((users?.users ?? []).map((u) => [u.id, u.email ?? ""]));
  return (
    <>
      <Panel title="People with admin access">
        <Table head={["Name", "Email", "Role", ""]}>
          {(team ?? []).map((t) => (
            <tr key={t.id}>
              <Td>
                {t.full_name ?? "—"}
                {t.id === me.id && <span className="ml-2 text-[12px] text-stone">(you)</span>}
              </Td>
              <Td>{emailOf.get(t.id)}</Td>
              <Td>
                <Pill tone={t.role === "owner" ? "info" : "neutral"}>{t.role === "owner" ? "Owner" : "Admin"}</Pill>
              </Td>
              <Td>{t.id !== me.id && <RemoveTeamMember id={t.id} name={t.full_name ?? emailOf.get(t.id) ?? "this person"} />}</Td>
            </tr>
          ))}
        </Table>
      </Panel>
      <Panel title="Give someone access">
        <p className="text-sm text-stone">Admins can manage everything except the team. Owners can also add and remove admins.</p>
        <AddTeamMemberForm />
      </Panel>
    </>
  );
}

export default function AdminTeamPage() {
  return (
    <>
      <AdminHeader title="Team" description="Who can sign in to this dashboard." />
      <Suspense fallback={<Loading />}>
        <Team />
      </Suspense>
    </>
  );
}
