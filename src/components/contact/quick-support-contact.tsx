"use client";

import { useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { MessageCircle, X } from "lucide-react";
import { ContactForm } from "@/components/contact/contact-form";

export function QuickSupportContact() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <article className="flex min-h-44 flex-col items-center justify-center rounded-2xl border border-border bg-card p-6 text-center shadow-(--shadow-card)">
        <span className="flex size-12 items-center justify-center rounded-full bg-brand-beige/60 text-brand-burgundy">
          <MessageCircle className="size-5" aria-hidden="true" />
        </span>
        <h2 className="mt-4 font-heading text-lg font-medium text-foreground">
          Quick Support
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Send your question through our customer enquiry form.
        </p>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-3 inline-flex min-h-9 items-center rounded-md px-3 text-sm font-semibold text-brand-burgundy underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-burgundy"
        >
          Contact Us
        </button>
      </article>

      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-[100] bg-brand-charcoal/55 backdrop-blur-sm data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
          <Dialog.Popup className="fixed left-1/2 top-1/2 z-[101] max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-brand-champagne/70 bg-background p-5 text-foreground shadow-2xl outline-none sm:p-8">
            <Dialog.Close
              aria-label="Close contact form"
              className="absolute right-3 top-3 grid size-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-brand-beige hover:text-brand-burgundy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-burgundy sm:right-5 sm:top-5"
            >
              <X aria-hidden="true" className="size-4" />
            </Dialog.Close>
            <Dialog.Title className="pr-10 font-heading text-2xl font-medium sm:text-3xl">
              Send Us a Message
            </Dialog.Title>
            <Dialog.Description className="mb-6 mt-2 text-sm leading-6 text-muted-foreground">
              Share a few details and our team can better understand how to help.
            </Dialog.Description>
            <ContactForm />
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
