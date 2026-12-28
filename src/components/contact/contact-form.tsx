"use client";

import { useRef, useState, type FormEvent } from "react";
import { LoaderCircle, Send } from "lucide-react";
import { CONTACT_SUBJECTS, contactMessageSchema } from "@/lib/contact-validation";

type FieldName = "fullName" | "email" | "subject" | "orderId" | "message";
type FieldErrors = Partial<Record<FieldName, string>>;

export function ContactForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const submissionLock = useRef(false);

  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submissionLock.current) return;
    setNotice(null);

    const formData = new FormData(event.currentTarget);
    const parsed = contactMessageSchema.safeParse({
      fullName: formData.get("fullName"),
      email: formData.get("email"),
      subject: formData.get("subject"),
      orderId: formData.get("orderId") ?? "",
      message: formData.get("message"),
    });

    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as FieldName | undefined;
        if (field && !nextErrors[field]) nextErrors[field] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    submissionLock.current = true;
    setPending(true);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...parsed.data,
          website: formData.get("website") ?? "",
        }),
      });
      const result = (await response.json().catch(() => null)) as {
        error?: string;
        errors?: Record<string, string>;
      } | null;
      if (!response.ok) {
        if (result?.errors) {
          const serverErrors: FieldErrors = {};
          for (const field of ["fullName", "email", "subject", "orderId", "message"] as const) {
            const message = result.errors[field];
            if (typeof message === "string") serverErrors[field] = message;
          }
          setErrors(serverErrors);
        }
        throw new Error(result?.error ?? "Your message could not be sent. Please try again.");
      }

      formRef.current?.reset();
      setNotice({ kind: "success", text: "Thank you. Your message has been received." });
    } catch (error) {
      setNotice({
        kind: "error",
        text: error instanceof Error ? error.message : "Your message could not be sent. Please try again.",
      });
    } finally {
      submissionLock.current = false;
      setPending(false);
    }
  }

  const fieldClass = "min-h-12 w-full rounded-lg border border-border bg-background px-3.5 py-3 text-sm text-foreground outline-none transition focus-visible:border-brand-burgundy focus-visible:ring-2 focus-visible:ring-brand-burgundy/20";
  const labelClass = "grid gap-2 text-sm font-medium text-foreground";

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className={labelClass} htmlFor="contact-full-name">
          <span className="inline-flex items-baseline gap-1">Full Name <span className="text-brand-burgundy" aria-hidden="true">*</span></span>
          <input id="contact-full-name" name="fullName" autoComplete="name" required maxLength={120} aria-invalid={Boolean(errors.fullName)} aria-describedby={errors.fullName ? "contact-full-name-error" : undefined} className={fieldClass} />
          {errors.fullName ? <span id="contact-full-name-error" className="text-xs font-normal text-destructive">{errors.fullName}</span> : null}
        </label>
        <label className={labelClass} htmlFor="contact-email">
          <span className="inline-flex items-baseline gap-1">Email Address <span className="text-brand-burgundy" aria-hidden="true">*</span></span>
          <input id="contact-email" name="email" type="email" autoComplete="email" required maxLength={254} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "contact-email-error" : undefined} className={fieldClass} />
          {errors.email ? <span id="contact-email-error" className="text-xs font-normal text-destructive">{errors.email}</span> : null}
        </label>
        <label className={labelClass} htmlFor="contact-subject">
          <span className="inline-flex items-baseline gap-1">Subject <span className="text-brand-burgundy" aria-hidden="true">*</span></span>
          <select id="contact-subject" name="subject" defaultValue="" required aria-invalid={Boolean(errors.subject)} aria-describedby={errors.subject ? "contact-subject-error" : undefined} className={fieldClass}>
            <option value="" disabled>Select a subject</option>
            {CONTACT_SUBJECTS.map((subject) => <option key={subject} value={subject}>{subject}</option>)}
          </select>
          {errors.subject ? <span id="contact-subject-error" className="text-xs font-normal text-destructive">{errors.subject}</span> : null}
        </label>
        <label className={labelClass} htmlFor="contact-order-id">
          Order ID <span className="text-xs font-normal text-muted-foreground">Optional</span>
          <input id="contact-order-id" name="orderId" maxLength={100} className={fieldClass} />
        </label>
        <label className={`${labelClass} sm:col-span-2`} htmlFor="contact-message">
          <span className="inline-flex items-baseline gap-1">Message <span className="text-brand-burgundy" aria-hidden="true">*</span></span>
          <textarea id="contact-message" name="message" rows={6} required minLength={10} maxLength={5000} aria-invalid={Boolean(errors.message)} aria-describedby={errors.message ? "contact-message-error" : "contact-message-hint"} className={`${fieldClass} min-h-36 resize-y`} />
          {errors.message ? <span id="contact-message-error" className="text-xs font-normal text-destructive">{errors.message}</span> : <span id="contact-message-hint" className="text-xs font-normal text-muted-foreground">Please provide at least 10 characters.</span>}
        </label>
      </div>

      <div className="absolute -left-[10000px] top-auto size-px overflow-hidden" aria-hidden="true">
        <label htmlFor="contact-website">Leave this field empty</label>
        <input id="contact-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      {notice ? (
        <p role={notice.kind === "error" ? "alert" : "status"} className={`mt-2 rounded-lg px-4 py-3 text-sm ${notice.kind === "error" ? "bg-destructive/10 text-destructive" : "bg-brand-beige/60 text-brand-burgundy"}`}>
          {notice.text}
        </p>
      ) : null}

      <div className="mt-4 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground"><span className="text-brand-burgundy">*</span> Required fields</p>
        <button type="submit" disabled={pending} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand-burgundy px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-burgundy/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-burgundy disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto">
          {pending ? <><LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> Sending...</> : <><Send className="size-4" aria-hidden="true" /> Send Message</>}
        </button>
      </div>
    </form>
  );
}
