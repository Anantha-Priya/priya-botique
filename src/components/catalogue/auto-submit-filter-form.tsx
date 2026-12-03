"use client";

import { useRef, type ReactNode } from "react";

interface AutoSubmitFilterFormProps {
  action: string;
  className?: string;
  children: ReactNode;
}

export function AutoSubmitFilterForm({
  action,
  className,
  children,
}: AutoSubmitFilterFormProps) {
  const submitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function scheduleSubmit(form: HTMLFormElement, delay: number) {
    if (submitTimer.current) clearTimeout(submitTimer.current);
    submitTimer.current = setTimeout(() => form.requestSubmit(), delay);
  }

  return (
    <form
      action={action}
      method="get"
      className={className}
      onChange={(event) => {
        const control = event.target;
        if (control instanceof HTMLInputElement && control.type === "number") return;
        scheduleSubmit(event.currentTarget, 120);
      }}
      onBlurCapture={(event) => {
        const control = event.target;
        if (control instanceof HTMLInputElement && control.type === "number") {
          scheduleSubmit(event.currentTarget, 0);
        }
      }}
    >
      {children}
    </form>
  );
}
