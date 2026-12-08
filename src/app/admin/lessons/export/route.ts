import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** CSV of lesson registrations for admins (opens in Excel / Google Sheets). */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return new NextResponse("Not found", { status: 404 });
  const db = await createClient();
  const { data: profile } = await db.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin" && profile?.role !== "owner") return new NextResponse("Not found", { status: 404 });

  const { data } = await db.from("lesson_registrations").select("created_at, student_name, age_group, guardian_name, phone, email, interest, preferred_schedule, status, notes, lessons(name)").order("created_at", { ascending: false });
  // Quote every cell; neutralise leading = + - @ so spreadsheets don't run formulas.
  const cell = (v: unknown) => {
    let s = v == null ? "" : String(v);
    if (/^[=+\-@]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const header = ["Registered", "Student", "Age group", "Guardian", "Phone", "Email", "Interest", "Preferred time", "Programme", "Status", "Notes"];
  const rows = (data ?? []).map((r) => {
    const lesson = (Array.isArray(r.lessons) ? r.lessons[0] : r.lessons) as { name: string } | null;
    return [r.created_at.slice(0, 10), r.student_name, r.age_group, r.guardian_name, r.phone, r.email, r.interest, r.preferred_schedule, lesson?.name, r.status, r.notes].map(cell).join(",");
  });
  const csv = "﻿" + [header.map(cell).join(","), ...rows].join("\r\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="lesson-registrations-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
