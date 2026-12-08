"use client";

import { useSearchParams } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { submitEnquiry, submitLessonRegistration } from "@/app/actions/forms";
import { buttonClass } from "@/components/ui/button";
import { Field, Input, Select, Textarea, describedBy } from "@/components/ui/fields";
import { WhatsAppIcon } from "@/components/ui/icons";
import { whatsappLink } from "@/lib/site";
import {
  AGE_GROUPS,
  ENQUIRY_TOPICS,
  LESSON_INTERESTS,
  LESSON_SCHEDULES,
  validateEnquiry,
  validateLesson,
  type Errors,
} from "@/lib/validation";
import { FormMessage, Honeypot, SentPanel, sendViaWhatsApp } from "./whatsapp-submit";

function useFormState<T extends Record<string, string>>(initial: T) {
  const [data, setData] = useState(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [done, setDone] = useState<{ url?: string; online: boolean } | null>(null);
  const [website, setWebsite] = useState("");
  const [pending, startTransition] = useTransition();
  const set = (k: keyof T) => (e: { target: { value: string } }) => setData((d) => ({ ...d, [k]: e.target.value }));
  return { data, set, errors, setErrors, message, setMessage, done, setDone, website, setWebsite, pending, startTransition };
}

function focusFirstError(errors: Errors, prefix: string) {
  const first = Object.keys(errors)[0];
  if (first) document.getElementById(`${prefix}-${first}`)?.focus();
}

const inputProps = (p: string, k: string, errors: Errors) => ({
  id: `${p}-${k}`,
  "aria-invalid": !!errors[k],
  "aria-describedby": describedBy(`${p}-${k}`, undefined, errors[k]),
});

/* ------------------------------ Lessons ------------------------------ */

export function LessonForm({ online }: { online: boolean }) {
  const p = useId();
  const f = useFormState({ name: "", age: "", guardian: "", phone: "", email: "", interest: "", schedule: "", notes: "" });
  const minor = f.data.age === "child" || f.data.age === "teen";

  if (f.done) {
    return f.done.online ? (
      <SentPanel
        title="You're registered"
        body="Thank you. The studio will contact you on the number you gave with class dates, times and fees."
        url={whatsappLink(`Hello Henry's Art, I just registered ${f.data.name.trim()} for art lessons on the website.`)}
      />
    ) : (
      <SentPanel title="Almost done" body="WhatsApp has opened with your registration. Press send and the studio will contact you with class dates and fees." url={f.done.url} />
    );
  }

  return (
    <form
      noValidate
      className="relative grid gap-6 border border-line bg-paper p-6 sm:grid-cols-2 sm:p-10"
      onSubmit={(e) => {
        e.preventDefault();
        const d = f.data;
        const errs = validateLesson(d);
        f.setErrors(errs);
        f.setMessage(null);
        if (Object.keys(errs).length) return focusFirstError(errs, p);
        if (!online) {
          const url = sendViaWhatsApp([
            "*Art lesson registration*",
            `Student: ${d.name.trim()} (${AGE_GROUPS[d.age as keyof typeof AGE_GROUPS]})`,
            minor && `Parent/guardian: ${d.guardian.trim()}`,
            `Phone: ${d.phone.trim()}`,
            d.email && `Email: ${d.email.trim()}`,
            `Wants to learn: ${d.interest}`,
            d.schedule && `Preferred time: ${d.schedule}`,
            d.notes && `Notes: ${d.notes.trim()}`,
          ]);
          return f.setDone({ url, online: false });
        }
        f.startTransition(async () => {
          const res = await submitLessonRegistration({ ...d, website: f.website });
          if (res.ok) return f.setDone({ online: true });
          if (res.errors) {
            f.setErrors(res.errors);
            focusFirstError(res.errors, p);
          }
          f.setMessage(res.message ?? null);
        });
      }}
    >
      <Honeypot value={f.website} onChange={f.setWebsite} />
      <Field id={`${p}-name`} label="Student's full name" required error={f.errors.name}>
        <Input {...inputProps(p, "name", f.errors)} autoComplete="name" value={f.data.name} onChange={f.set("name")} />
      </Field>
      <Field id={`${p}-age`} label="Age group" required error={f.errors.age}>
        <Select {...inputProps(p, "age", f.errors)} value={f.data.age} onChange={f.set("age")}>
          <option value="">Choose</option>
          {Object.entries(AGE_GROUPS).map(([v, label]) => (
            <option key={v} value={v}>
              {label}
            </option>
          ))}
        </Select>
      </Field>
      {minor && (
        <Field id={`${p}-guardian`} label="Parent or guardian's name" required error={f.errors.guardian} className="sm:col-span-2">
          <Input {...inputProps(p, "guardian", f.errors)} value={f.data.guardian} onChange={f.set("guardian")} />
        </Field>
      )}
      <Field id={`${p}-phone`} label="Phone / WhatsApp" required error={f.errors.phone}>
        <Input {...inputProps(p, "phone", f.errors)} type="tel" autoComplete="tel" value={f.data.phone} onChange={f.set("phone")} />
      </Field>
      <Field id={`${p}-email`} label="Email" error={f.errors.email}>
        <Input {...inputProps(p, "email", f.errors)} type="email" autoComplete="email" value={f.data.email} onChange={f.set("email")} />
      </Field>
      <Field id={`${p}-interest`} label="What would you like to learn?" required error={f.errors.interest}>
        <Select {...inputProps(p, "interest", f.errors)} value={f.data.interest} onChange={f.set("interest")}>
          <option value="">Choose</option>
          {LESSON_INTERESTS.map((i) => (
            <option key={i}>{i}</option>
          ))}
        </Select>
      </Field>
      <Field id={`${p}-schedule`} label="Preferred time" error={f.errors.schedule}>
        <Select {...inputProps(p, "schedule", f.errors)} value={f.data.schedule} onChange={f.set("schedule")}>
          <option value="">No preference</option>
          {LESSON_SCHEDULES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
      </Field>
      <Field id={`${p}-notes`} label="Anything we should know?" error={f.errors.notes} className="sm:col-span-2">
        <Textarea {...inputProps(p, "notes", f.errors)} rows={4} value={f.data.notes} onChange={f.set("notes")} placeholder="Experience level, goals, questions" />
      </Field>
      <div className="flex flex-col gap-3 border-t border-line pt-6 sm:col-span-2">
        <FormMessage message={f.message} />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] text-stone">{online ? "The studio will contact you to confirm." : "Registering opens WhatsApp with your details filled in."}</p>
          <button type="submit" disabled={f.pending} className={buttonClass("primary")}>
            {online ? (f.pending ? "Registering…" : "Register") : <><WhatsAppIcon size={18} /> Register on WhatsApp</>}
          </button>
        </div>
      </div>
    </form>
  );
}

/* ------------------------------ Contact ------------------------------ */

export function ContactForm({ online }: { online: boolean }) {
  const p = useId();
  const params = useSearchParams();
  const topicParam = params.get("topic");
  const initialTopic = ENQUIRY_TOPICS.find((t) => t.toLowerCase().startsWith(topicParam ?? "-")) ?? "";
  const f = useFormState({ name: "", phone: "", email: "", topic: initialTopic as string, message: "" });

  if (f.done) {
    return f.done.online ? (
      <SentPanel title="Message sent" body="Thank you. The studio has your message and will reply on the phone number or email you gave." />
    ) : (
      <SentPanel title="Message ready to send" body="WhatsApp has opened with your message. Press send and the studio will reply as soon as possible." url={f.done.url} />
    );
  }

  return (
    <form
      noValidate
      className="relative grid gap-6 border border-line bg-paper p-6 sm:grid-cols-2 sm:p-10"
      onSubmit={(e) => {
        e.preventDefault();
        const d = f.data;
        const errs = validateEnquiry(d);
        f.setErrors(errs);
        f.setMessage(null);
        if (Object.keys(errs).length) return focusFirstError(errs, p);
        if (!online) {
          const url = sendViaWhatsApp([`*${d.topic || "Enquiry"}*`, d.message.trim(), "", `Name: ${d.name.trim()}`, `Phone: ${d.phone.trim()}`, d.email && `Email: ${d.email.trim()}`]);
          return f.setDone({ url, online: false });
        }
        f.startTransition(async () => {
          const res = await submitEnquiry({ ...d, website: f.website });
          if (res.ok) return f.setDone({ online: true });
          if (res.errors) {
            f.setErrors(res.errors);
            focusFirstError(res.errors, p);
          }
          f.setMessage(res.message ?? null);
        });
      }}
    >
      <Honeypot value={f.website} onChange={f.setWebsite} />
      <Field id={`${p}-name`} label="Name" required error={f.errors.name}>
        <Input {...inputProps(p, "name", f.errors)} autoComplete="name" value={f.data.name} onChange={f.set("name")} />
      </Field>
      <Field id={`${p}-phone`} label="Phone / WhatsApp" required error={f.errors.phone}>
        <Input {...inputProps(p, "phone", f.errors)} type="tel" autoComplete="tel" value={f.data.phone} onChange={f.set("phone")} />
      </Field>
      <Field id={`${p}-email`} label="Email" error={f.errors.email}>
        <Input {...inputProps(p, "email", f.errors)} type="email" autoComplete="email" value={f.data.email} onChange={f.set("email")} />
      </Field>
      <Field id={`${p}-topic`} label="Topic" error={f.errors.topic}>
        <Select {...inputProps(p, "topic", f.errors)} value={f.data.topic} onChange={f.set("topic")}>
          <option value="">Choose a topic</option>
          {ENQUIRY_TOPICS.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </Select>
      </Field>
      <Field id={`${p}-message`} label="Message" required error={f.errors.message} className="sm:col-span-2">
        <Textarea {...inputProps(p, "message", f.errors)} rows={6} value={f.data.message} onChange={f.set("message")} />
      </Field>
      <div className="flex flex-col gap-3 border-t border-line pt-6 sm:col-span-2">
        <FormMessage message={f.message} />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] text-stone">{online ? "The studio will reply on the phone number or email you give." : "Sending opens WhatsApp with your message filled in."}</p>
          <button type="submit" disabled={f.pending} className={buttonClass("primary")}>
            {online ? (f.pending ? "Sending…" : "Send message") : <><WhatsAppIcon size={18} /> Send on WhatsApp</>}
          </button>
        </div>
      </div>
    </form>
  );
}
