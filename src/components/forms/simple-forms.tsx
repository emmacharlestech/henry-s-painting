"use client";

import { useSearchParams } from "next/navigation";
import { useId, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { Field, Input, Select, Textarea, describedBy } from "@/components/ui/fields";
import { WhatsAppIcon } from "@/components/ui/icons";
import { SentPanel, sendViaWhatsApp } from "./whatsapp-submit";

type Errors = Partial<Record<string, string>>;
const PHONE = /^\+?[\d\s-]{10,15}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function useFormState<T extends Record<string, string>>(initial: T) {
  const [data, setData] = useState(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [sentUrl, setSentUrl] = useState<string | null>(null);
  const set = (k: keyof T) => (e: { target: { value: string } }) => setData((d) => ({ ...d, [k]: e.target.value }));
  return { data, set, errors, setErrors, sentUrl, setSentUrl };
}

function focusFirstError(errors: Errors, prefix: string) {
  const first = Object.keys(errors)[0];
  if (first) document.getElementById(`${prefix}-${first}`)?.focus();
}

/* ------------------------------ Lessons ------------------------------ */

export function LessonForm() {
  const p = useId();
  const f = useFormState({ name: "", age: "", guardian: "", phone: "", email: "", interest: "", schedule: "", notes: "" });
  const minor = f.data.age === "Child (under 12)" || f.data.age === "Teen (12–17)";

  if (f.sentUrl) {
    return (
      <SentPanel
        title="Almost done"
        body="WhatsApp has opened with your registration. Press send and the studio will contact you with class dates and fees."
        url={f.sentUrl}
      />
    );
  }

  return (
    <form
      noValidate
      className="grid gap-6 border border-line bg-paper p-6 sm:grid-cols-2 sm:p-10"
      onSubmit={(e) => {
        e.preventDefault();
        const d = f.data;
        const errs: Errors = {};
        if (d.name.trim().length < 2) errs.name = "Enter the student's name.";
        if (!d.age) errs.age = "Choose an age group.";
        if (minor && d.guardian.trim().length < 2) errs.guardian = "Enter a parent or guardian's name.";
        if (!PHONE.test(d.phone.trim())) errs.phone = "Enter a phone number we can reach you on.";
        if (d.email && !EMAIL.test(d.email)) errs.email = "Check the email address.";
        if (!d.interest) errs.interest = "Choose what you'd like to learn.";
        f.setErrors(errs);
        if (Object.keys(errs).length) return focusFirstError(errs, p);
        f.setSentUrl(
          sendViaWhatsApp([
            "*Art lesson registration*",
            `Student: ${d.name.trim()} (${d.age})`,
            minor && `Parent/guardian: ${d.guardian.trim()}`,
            `Phone: ${d.phone.trim()}`,
            d.email && `Email: ${d.email.trim()}`,
            `Wants to learn: ${d.interest}`,
            d.schedule && `Preferred time: ${d.schedule}`,
            d.notes && `Notes: ${d.notes.trim()}`,
          ]),
        );
      }}
    >
      <Field id={`${p}-name`} label="Student's full name" required error={f.errors.name}>
        <Input id={`${p}-name`} autoComplete="name" value={f.data.name} onChange={f.set("name")} aria-invalid={!!f.errors.name} aria-describedby={describedBy(`${p}-name`, undefined, f.errors.name)} />
      </Field>
      <Field id={`${p}-age`} label="Age group" required error={f.errors.age}>
        <Select id={`${p}-age`} value={f.data.age} onChange={f.set("age")} aria-invalid={!!f.errors.age} aria-describedby={describedBy(`${p}-age`, undefined, f.errors.age)}>
          <option value="">Choose</option>
          <option>Child (under 12)</option>
          <option>Teen (12–17)</option>
          <option>Adult (18+)</option>
        </Select>
      </Field>
      {minor && (
        <Field id={`${p}-guardian`} label="Parent or guardian's name" required error={f.errors.guardian} className="sm:col-span-2">
          <Input id={`${p}-guardian`} value={f.data.guardian} onChange={f.set("guardian")} aria-invalid={!!f.errors.guardian} aria-describedby={describedBy(`${p}-guardian`, undefined, f.errors.guardian)} />
        </Field>
      )}
      <Field id={`${p}-phone`} label="Phone / WhatsApp" required error={f.errors.phone}>
        <Input id={`${p}-phone`} type="tel" autoComplete="tel" value={f.data.phone} onChange={f.set("phone")} aria-invalid={!!f.errors.phone} aria-describedby={describedBy(`${p}-phone`, undefined, f.errors.phone)} />
      </Field>
      <Field id={`${p}-email`} label="Email" error={f.errors.email}>
        <Input id={`${p}-email`} type="email" autoComplete="email" value={f.data.email} onChange={f.set("email")} aria-invalid={!!f.errors.email} aria-describedby={describedBy(`${p}-email`, undefined, f.errors.email)} />
      </Field>
      <Field id={`${p}-interest`} label="What would you like to learn?" required error={f.errors.interest}>
        <Select id={`${p}-interest`} value={f.data.interest} onChange={f.set("interest")} aria-invalid={!!f.errors.interest} aria-describedby={describedBy(`${p}-interest`, undefined, f.errors.interest)}>
          <option value="">Choose</option>
          <option>Drawing</option>
          <option>Painting</option>
          <option>Sculpture</option>
          <option>Not sure yet</option>
        </Select>
      </Field>
      <Field id={`${p}-schedule`} label="Preferred time">
        <Select id={`${p}-schedule`} value={f.data.schedule} onChange={f.set("schedule")}>
          <option value="">No preference</option>
          <option>Weekdays</option>
          <option>Weekends</option>
          <option>School holidays</option>
        </Select>
      </Field>
      <Field id={`${p}-notes`} label="Anything we should know?" className="sm:col-span-2">
        <Textarea id={`${p}-notes`} rows={4} value={f.data.notes} onChange={f.set("notes")} placeholder="Experience level, goals, questions" />
      </Field>
      <div className="flex flex-col gap-3 border-t border-line pt-6 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[13px] text-stone">Registering opens WhatsApp with your details filled in.</p>
        <button type="submit" className={buttonClass("primary")}>
          <WhatsAppIcon size={18} /> Register on WhatsApp
        </button>
      </div>
    </form>
  );
}

/* ------------------------------ Contact ------------------------------ */

const TOPICS = ["General enquiry", "Buying an artwork", "Commission", "Printing", "Art lessons", "Order or delivery"];

export function ContactForm() {
  const p = useId();
  const params = useSearchParams();
  const topicParam = params.get("topic");
  const initialTopic = TOPICS.find((t) => t.toLowerCase().startsWith(topicParam ?? "-")) ?? "";
  const f = useFormState({ name: "", phone: "", email: "", topic: initialTopic, message: "" });

  if (f.sentUrl) {
    return <SentPanel title="Message ready to send" body="WhatsApp has opened with your message. Press send and the studio will reply as soon as possible." url={f.sentUrl} />;
  }

  return (
    <form
      noValidate
      className="grid gap-6 border border-line bg-paper p-6 sm:grid-cols-2 sm:p-10"
      onSubmit={(e) => {
        e.preventDefault();
        const d = f.data;
        const errs: Errors = {};
        if (d.name.trim().length < 2) errs.name = "Enter your name.";
        if (!PHONE.test(d.phone.trim())) errs.phone = "Enter a phone number we can reach you on.";
        if (d.email && !EMAIL.test(d.email)) errs.email = "Check the email address.";
        if (d.message.trim().length < 10) errs.message = "Write a short message (at least 10 characters).";
        f.setErrors(errs);
        if (Object.keys(errs).length) return focusFirstError(errs, p);
        f.setSentUrl(
          sendViaWhatsApp([
            `*${d.topic || "Enquiry"}*`,
            d.message.trim(),
            "",
            `Name: ${d.name.trim()}`,
            `Phone: ${d.phone.trim()}`,
            d.email && `Email: ${d.email.trim()}`,
          ]),
        );
      }}
    >
      <Field id={`${p}-name`} label="Name" required error={f.errors.name}>
        <Input id={`${p}-name`} autoComplete="name" value={f.data.name} onChange={f.set("name")} aria-invalid={!!f.errors.name} aria-describedby={describedBy(`${p}-name`, undefined, f.errors.name)} />
      </Field>
      <Field id={`${p}-phone`} label="Phone / WhatsApp" required error={f.errors.phone}>
        <Input id={`${p}-phone`} type="tel" autoComplete="tel" value={f.data.phone} onChange={f.set("phone")} aria-invalid={!!f.errors.phone} aria-describedby={describedBy(`${p}-phone`, undefined, f.errors.phone)} />
      </Field>
      <Field id={`${p}-email`} label="Email" error={f.errors.email}>
        <Input id={`${p}-email`} type="email" autoComplete="email" value={f.data.email} onChange={f.set("email")} aria-invalid={!!f.errors.email} aria-describedby={describedBy(`${p}-email`, undefined, f.errors.email)} />
      </Field>
      <Field id={`${p}-topic`} label="Topic">
        <Select id={`${p}-topic`} value={f.data.topic} onChange={f.set("topic")}>
          <option value="">Choose a topic</option>
          {TOPICS.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </Select>
      </Field>
      <Field id={`${p}-message`} label="Message" required error={f.errors.message} className="sm:col-span-2">
        <Textarea id={`${p}-message`} rows={6} value={f.data.message} onChange={f.set("message")} aria-invalid={!!f.errors.message} aria-describedby={describedBy(`${p}-message`, undefined, f.errors.message)} />
      </Field>
      <div className="flex flex-col gap-3 border-t border-line pt-6 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[13px] text-stone">Sending opens WhatsApp with your message filled in.</p>
        <button type="submit" className={buttonClass("primary")}>
          <WhatsAppIcon size={18} /> Send on WhatsApp
        </button>
      </div>
    </form>
  );
}
