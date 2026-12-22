"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { LoaderCircle, Send } from "lucide-react";
import { CONTACT_SUBJECTS, contactMessageSchema } from "@/lib/contact-validation";

type FieldName = "fullName" | "email" | "subject" | "orderId" | "message";
type FieldErrors = Partial<Record<FieldName, string>>;

interface TurnstileApi {
  render(
    container: HTMLElement,
    options: {
      sitekey: string;
      action?: string;
      theme?: "light" | "dark" | "auto";
      callback?: (token: string) => void;
      "expired-callback"?: () => void;
      "error-callback"?: () => void;
    },
  ): string;
  reset(widgetId?: string): void;
  remove(widgetId?: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const TURNSTILE_SCRIPT_ID = "cf-turnstile-script";
const TURNSTILE_SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";

export function ContactForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const turnstileContainerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | undefined>(undefined);
  const submissionLock = useRef(false);

  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [turnstileToken, setTurnstileToken] = useState("");
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const isProduction = process.env.NODE_ENV === "production";
  const turnstileConfigured = Boolean(TURNSTILE_SITE_KEY);
  const missingProductionCaptcha = isProduction && !turnstileConfigured;

  useEffect(() => {
    if (!turnstileConfigured || !turnstileContainerRef.current) return;

    let cancelled = false;

    function mountWidget() {
      if (
        cancelled ||
        !turnstileContainerRef.current ||
        !window.turnstile ||
        widgetIdRef.current !== undefined
      ) {
        return;
      }

      widgetIdRef.current = window.turnstile.render(
        turnstileContainerRef.current,
        {
          sitekey: TURNSTILE_SITE_KEY,
          action: "contact",
          theme: "light",
          callback: (token) => {
            setTurnstileToken(token);
            setNotice((current) =>
              current?.kind === "error" ? null : current,
            );
          },
          "expired-callback": () => {
            setTurnstileToken("");
            setNotice({
              kind: "error",
              text: "Verification expired. Please complete the check again.",
            });
          },
          "error-callback": () => {
            setTurnstileToken("");
            setNotice({
              kind: "error",
              text: "Security verification could not load. Please try again.",
            });
          },
        },
      );
    }

    if (window.turnstile) {
      mountWidget();
    } else {
      let script = document.getElementById(
        TURNSTILE_SCRIPT_ID,
      ) as HTMLScriptElement | null;

      if (!script) {
        script = document.createElement("script");
        script.id = TURNSTILE_SCRIPT_ID;
        script.src =
          "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }

      script.addEventListener("load", mountWidget);
      return () => {
        cancelled = true;
        script?.removeEventListener("load", mountWidget);
        if (widgetIdRef.current !== undefined && window.turnstile) {
          window.turnstile.remove(widgetIdRef.current);
          widgetIdRef.current = undefined;
        }
      };
    }

    return () => {
      cancelled = true;
      if (widgetIdRef.current !== undefined && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = undefined;
      }
    };
  }, [turnstileConfigured]);

  function resetTurnstileWidget() {
    setTurnstileToken("");
    if (widgetIdRef.current !== undefined && window.turnstile) {
      window.turnstile.reset(widgetIdRef.current);
    }
  }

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

    if (missingProductionCaptcha) {
      setErrors({});
      setNotice({
        kind: "error",
        text: "Bot verification is temporarily unavailable. Please try again later.",
      });
      return;
    }

    if (turnstileConfigured && !turnstileToken) {
      setErrors({});
      setNotice({
        kind: "error",
        text: "Please complete the verification check before sending your message.",
      });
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
          turnstileToken,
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
        resetTurnstileWidget();
        throw new Error(result?.error ?? "Your message could not be sent. Please try again.");
      }

      formRef.current?.reset();
      resetTurnstileWidget();
      setNotice({ kind: "success", text: "Thank you. Your message has been received." });
    } catch (error) {
      resetTurnstileWidget();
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

      {turnstileConfigured ? (
        <div className="pt-1">
          <div ref={turnstileContainerRef} className="min-h-16" />
        </div>
      ) : missingProductionCaptcha ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
          Bot verification is not configured. Please try again later.
        </p>
      ) : null}

      {notice ? (
        <p role={notice.kind === "error" ? "alert" : "status"} className={`mt-2 rounded-lg px-4 py-3 text-sm ${notice.kind === "error" ? "bg-destructive/10 text-destructive" : "bg-brand-beige/60 text-brand-burgundy"}`}>
          {notice.text}
        </p>
      ) : null}

      <div className="mt-4 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground"><span className="text-brand-burgundy">*</span> Required fields</p>
        <button type="submit" disabled={pending || missingProductionCaptcha} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand-burgundy px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-burgundy/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-burgundy disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto">
          {pending ? <><LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> Sending...</> : <><Send className="size-4" aria-hidden="true" /> Send Message</>}
        </button>
      </div>
    </form>
  );
}
