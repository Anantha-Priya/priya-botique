import type { Metadata } from "next";
import Image from "next/image";
import { Clock3, Mail, Phone } from "lucide-react";
import Link from "next/link";
import { QuickSupportContact } from "@/components/contact/quick-support-contact";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with PRIYA'S BOUTIQUE or send a customer enquiry.",
};

const contactCards = [
  {
    title: "Email Support",
    icon: Mail,
    value: process.env.CONTACT_SUPPORT_EMAIL?.trim() || "priyasolairaj133@gmail.com",
    fallback: "Please use the enquiry form below.",
    kind: "email",
  },
  {
    title: "Phone Support",
    icon: Phone,
    value: process.env.CONTACT_SUPPORT_PHONE?.trim() || "9876543221",
    fallback: "Please use the enquiry form below.",
    kind: "phone",
  },
  {
    title: "Customer Support Hours",
    icon: Clock3,
    value: process.env.CONTACT_SUPPORT_HOURS?.trim() || "Monday – Saturday\n9:00 AM – 6:00 PM",
    fallback: "Please use the enquiry form below.",
    kind: "hours",
  },
] as const;

export default function ContactPage() {
  return (
    <main className="relative isolate flex-1">
      <div className="absolute inset-0 -z-10">
        <Image
          src="/images/south-indian-bridal-editorial.jpg"
          alt=""
          fill
          sizes="100vw"
          loading="lazy"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-white/70" />
      </div>
      <section aria-labelledby="get-in-touch-heading" className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <header className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-burgundy">PRIYA&apos;S BOUTIQUE</p>
          <h1 id="get-in-touch-heading" className="mt-3 font-heading text-4xl font-medium text-foreground sm:text-5xl">Get in Touch</h1>
          <p className="mt-4 text-sm leading-7 text-muted-foreground sm:text-base">We&apos;re here to help you, so feel free to contact us.</p>
        </header>

        <div className="mt-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {contactCards.map(({ title, icon: Icon, value, fallback, kind }) => {
            const emailIsValid = kind === "email" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
            const phoneDigits = kind === "phone" ? value.replace(/\D/g, "") : "";
            const phoneIsValid = kind === "phone" && /^\+?[\d\s().-]{7,20}$/.test(value) && phoneDigits.length >= 7;
            const href = emailIsValid
              ? `mailto:${value}`
              : phoneIsValid
                ? `tel:${value.replace(/[^+\d]/g, "")}`
                : null;
            return (
              <article key={title} className="flex min-h-44 flex-col items-center justify-center rounded-2xl border border-border bg-card p-6 text-center shadow-(--shadow-card)">
                <span className="flex size-12 items-center justify-center rounded-full bg-brand-beige/60 text-brand-burgundy"><Icon className="size-5" aria-hidden="true" /></span>
                <h2 className="mt-4 font-heading text-lg font-medium text-foreground">{title}</h2>
                {href ? <Link href={href} className="mt-2 break-all text-sm text-brand-burgundy underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-burgundy">{value}</Link> : <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">{value || fallback}</p>}
              </article>
            );
          })}

          <QuickSupportContact />
        </div>
      </section>
    </main>
  );
}
