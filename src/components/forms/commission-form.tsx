"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { Field, Input, Select, Textarea, describedBy } from "@/components/ui/fields";
import { CloseIcon, UploadIcon, WhatsAppIcon } from "@/components/ui/icons";
import { cn } from "@/lib/format";
import { SentPanel, sendViaWhatsApp } from "./whatsapp-submit";

const TYPES = [
  { value: "painting", label: "Painting", hint: "Portraits and original paintings" },
  { value: "pencil-drawing", label: "Pencil drawing", hint: "Detailed portraits from your photos" },
  { value: "sculpture", label: "Sculpture", hint: "Busts, masks and relief work" },
  { value: "other", label: "Something else", hint: "Murals, gifts or a new idea" },
] as const;

const BUDGETS = ["Under ₦50,000", "₦50,000 – ₦150,000", "₦150,000 – ₦500,000", "₦500,000 – ₦1,000,000", "Above ₦1,000,000", "Not sure yet"];
const STEPS = ["Type", "Your idea", "Size & budget", "Contact", "Review"];
const MAX_FILES = 5;
const MAX_MB = 8;

type Ref = { file: File; url: string };
type Errors = Partial<Record<string, string>>;

export function CommissionForm() {
  const params = useSearchParams();
  const initialType = TYPES.some((t) => t.value === params.get("type")) ? (params.get("type") as string) : "";
  const uid = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);

  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [sentUrl, setSentUrl] = useState<string | null>(null);
  const [refs, setRefs] = useState<Ref[]>([]);
  const [data, setData] = useState({
    type: initialType,
    idea: "",
    dimensions: "",
    deadline: "",
    budget: "",
    name: "",
    phone: "",
    email: "",
    location: "",
  });
  const set = (k: keyof typeof data) => (e: { target: { value: string } }) => setData((d) => ({ ...d, [k]: e.target.value }));

  // Release preview URLs when the component unmounts.
  const refsRef = useRef(refs);
  useEffect(() => {
    refsRef.current = refs;
  }, [refs]);
  useEffect(() => () => refsRef.current.forEach((r) => URL.revokeObjectURL(r.url)), []);

  function validate(s: number): Errors {
    const e: Errors = {};
    if (s === 0 && !data.type) e.type = "Choose the kind of artwork you want.";
    if (s === 1 && data.idea.trim().length < 20) e.idea = "Tell us a little more (at least 20 characters).";
    if (s === 2 && !data.budget) e.budget = "Choose a budget range, or “Not sure yet”.";
    if (s === 3) {
      if (data.name.trim().length < 2) e.name = "Enter your name.";
      if (!/^\+?[\d\s-]{10,15}$/.test(data.phone.trim())) e.phone = "Enter a phone number we can reach you on, e.g. 0803 123 4567.";
      if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) e.email = "Check the email address.";
    }
    return e;
  }

  function go(next: number) {
    if (next > step) {
      const e = validate(step);
      setErrors(e);
      if (Object.keys(e).length) return;
    }
    setStep(next);
    requestAnimationFrame(() => headingRef.current?.focus());
  }

  function addFiles(list: FileList | null) {
    if (!list) return;
    const incoming = Array.from(list);
    const bad = incoming.find((f) => !f.type.startsWith("image/") || f.size > MAX_MB * 1024 * 1024);
    const room = MAX_FILES - refs.length;
    setErrors((e) => ({
      ...e,
      files: bad ? `Only images up to ${MAX_MB} MB each.` : incoming.length > room ? `You can add up to ${MAX_FILES} images.` : undefined,
    }));
    const ok = incoming.filter((f) => f.type.startsWith("image/") && f.size <= MAX_MB * 1024 * 1024).slice(0, room);
    setRefs((r) => [...r, ...ok.map((file) => ({ file, url: URL.createObjectURL(file) }))]);
  }

  function submit() {
    const typeLabel = TYPES.find((t) => t.value === data.type)?.label ?? data.type;
    const url = sendViaWhatsApp([
      "*New commission request*",
      `Type: ${typeLabel}`,
      `Idea: ${data.idea.trim()}`,
      data.dimensions && `Size: ${data.dimensions}`,
      data.deadline && `Needed by: ${data.deadline}`,
      `Budget: ${data.budget}`,
      refs.length > 0 && `Reference images: ${refs.length} (I will send them in this chat)`,
      "",
      `Name: ${data.name.trim()}`,
      `Phone: ${data.phone.trim()}`,
      data.email && `Email: ${data.email.trim()}`,
      data.location && `Location: ${data.location.trim()}`,
    ]);
    setSentUrl(url);
  }

  if (sentUrl) {
    return (
      <SentPanel
        title="Your request is ready to send"
        body="WhatsApp has opened with your commission details. Press send in WhatsApp and Henry will reply with questions or a quote."
        note={refs.length > 0 ? `Remember to attach your ${refs.length} reference image${refs.length > 1 ? "s" : ""} in the WhatsApp chat.` : undefined}
        url={sentUrl}
      />
    );
  }

  const id = (n: string) => `${uid}-${n}`;

  return (
    <div className="flex flex-col gap-8">
      <ol className="grid grid-cols-5 gap-2" aria-label="Progress">
        {STEPS.map((label, i) => (
          <li key={label} className="flex flex-col gap-2" aria-current={i === step ? "step" : undefined}>
            <span className={cn("h-0.5", i <= step ? "bg-navy" : "bg-line")} />
            <span className={cn("hidden text-[12px] sm:block", i === step ? "text-navy" : "text-stone")}>{label}</span>
          </li>
        ))}
      </ol>

      <form
        noValidate
        className="flex flex-col gap-8 border border-line bg-paper p-6 sm:p-10"
        onSubmit={(e) => {
          e.preventDefault();
          if (step < STEPS.length - 1) go(step + 1);
          else submit();
        }}
      >
        <h2 ref={headingRef} tabIndex={-1} className="text-2xl text-navy outline-none sm:text-3xl">
          <span className="sr-only">
            Step {step + 1} of {STEPS.length}:{" "}
          </span>
          {["What would you like made?", "Tell us your idea", "Size, timing and budget", "How can we reach you?", "Check and send"][step]}
        </h2>

        {step === 0 && (
          <fieldset className="flex flex-col gap-3">
            <legend className="sr-only">Type of artwork</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {TYPES.map((t) => (
                <label
                  key={t.value}
                  className={cn(
                    "flex cursor-pointer flex-col gap-1 border p-5 transition-colors",
                    data.type === t.value ? "border-navy bg-ivory" : "border-line hover:border-stone",
                  )}
                >
                  <input type="radio" name="type" value={t.value} checked={data.type === t.value} onChange={set("type")} className="sr-only" />
                  <span className="font-serif text-xl text-navy">{t.label}</span>
                  <span className="text-sm text-stone">{t.hint}</span>
                </label>
              ))}
            </div>
            {errors.type && (
              <p role="alert" className="text-[13px] text-danger">
                {errors.type}
              </p>
            )}
          </fieldset>
        )}

        {step === 1 && (
          <>
            <Field id={id("idea")} label="Describe your idea" required hint="Who or what is it of? Where will it hang or stand? Any colours, mood or story behind it?" error={errors.idea}>
              <Textarea id={id("idea")} value={data.idea} onChange={set("idea")} rows={6} aria-invalid={!!errors.idea} aria-describedby={describedBy(id("idea"), "x", errors.idea)} />
            </Field>
            <div className="flex flex-col gap-3">
              <p className="text-sm font-medium">
                Reference photos <span className="font-normal text-stone">(optional, up to {MAX_FILES})</span>
              </p>
              <label
                htmlFor={id("files")}
                className="flex cursor-pointer flex-col items-center gap-2 border border-dashed border-stone/40 bg-ivory px-6 py-8 text-center text-sm text-stone hover:border-navy"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  addFiles(e.dataTransfer.files);
                }}
              >
                <UploadIcon className="text-navy" />
                <span>
                  <span className="text-navy underline underline-offset-4">Choose photos</span> or drag them here
                </span>
                <span className="text-[12px]">JPG or PNG, up to {MAX_MB} MB each</span>
              </label>
              <input id={id("files")} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => addFiles(e.target.files)} />
              {errors.files && (
                <p role="alert" className="text-[13px] text-danger">
                  {errors.files}
                </p>
              )}
              {refs.length > 0 && (
                <ul className="flex flex-wrap gap-3">
                  {refs.map((r, i) => (
                    <li key={r.url} className="relative h-20 w-20">
                      <Image src={r.url} alt={`Reference ${i + 1}`} fill unoptimized className="object-cover ring-1 ring-line" />
                      <button
                        type="button"
                        aria-label={`Remove reference ${i + 1}`}
                        className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-navy text-ivory"
                        onClick={() => {
                          URL.revokeObjectURL(r.url);
                          setRefs((all) => all.filter((x) => x.url !== r.url));
                        }}
                      >
                        <CloseIcon size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-[13px] text-stone">For now you&apos;ll attach these photos in WhatsApp when you send your request.</p>
            </div>
          </>
        )}

        {step === 2 && (
          <div className="grid gap-6 sm:grid-cols-2">
            <Field id={id("dim")} label="Size" hint="e.g. 24 × 36 inches, or “life-size bust”">
              <Input id={id("dim")} value={data.dimensions} onChange={set("dimensions")} />
            </Field>
            <Field id={id("deadline")} label="Needed by">
              <Input id={id("deadline")} type="date" value={data.deadline} onChange={set("deadline")} />
            </Field>
            <Field id={id("budget")} label="Budget" required error={errors.budget} className="sm:col-span-2">
              <Select id={id("budget")} value={data.budget} onChange={set("budget")} aria-invalid={!!errors.budget} aria-describedby={describedBy(id("budget"), undefined, errors.budget)}>
                <option value="">Choose a range</option>
                {BUDGETS.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </Select>
            </Field>
          </div>
        )}

        {step === 3 && (
          <div className="grid gap-6 sm:grid-cols-2">
            <Field id={id("name")} label="Full name" required error={errors.name}>
              <Input id={id("name")} autoComplete="name" value={data.name} onChange={set("name")} aria-invalid={!!errors.name} aria-describedby={describedBy(id("name"), undefined, errors.name)} />
            </Field>
            <Field id={id("phone")} label="Phone / WhatsApp" required error={errors.phone}>
              <Input id={id("phone")} type="tel" autoComplete="tel" value={data.phone} onChange={set("phone")} aria-invalid={!!errors.phone} aria-describedby={describedBy(id("phone"), undefined, errors.phone)} />
            </Field>
            <Field id={id("email")} label="Email" error={errors.email}>
              <Input id={id("email")} type="email" autoComplete="email" value={data.email} onChange={set("email")} aria-invalid={!!errors.email} aria-describedby={describedBy(id("email"), undefined, errors.email)} />
            </Field>
            <Field id={id("loc")} label="City and state">
              <Input id={id("loc")} autoComplete="address-level2" value={data.location} onChange={set("location")} />
            </Field>
          </div>
        )}

        {step === 4 && (
          <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-[10rem_1fr]">
            {[
              ["Type", TYPES.find((t) => t.value === data.type)?.label],
              ["Idea", data.idea],
              ["Reference photos", refs.length ? `${refs.length} selected` : "None"],
              ["Size", data.dimensions || "Not specified"],
              ["Needed by", data.deadline || "Flexible"],
              ["Budget", data.budget],
              ["Name", data.name],
              ["Phone", data.phone],
              ["Email", data.email || "—"],
              ["Location", data.location || "—"],
            ].map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-stone">{k}</dt>
                <dd className="whitespace-pre-line text-charcoal">{v}</dd>
              </div>
            ))}
          </dl>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
          {step > 0 ? (
            <button type="button" className={buttonClass("text")} onClick={() => go(step - 1)}>
              Back
            </button>
          ) : (
            <span />
          )}
          <button type="submit" className={buttonClass("primary")}>
            {step < STEPS.length - 1 ? (
              "Continue"
            ) : (
              <>
                <WhatsAppIcon size={18} /> Send request on WhatsApp
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
