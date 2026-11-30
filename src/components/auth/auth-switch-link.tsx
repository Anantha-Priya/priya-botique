"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

export function AuthSwitchLink({
  mode,
  children,
  className,
}: {
  mode: "login" | "register";
  children: ReactNode;
  className?: string;
}) {
  const searchParams = useSearchParams();
  const next = searchParams.get("next");
  const href = next
    ? `/${mode}?next=${encodeURIComponent(next)}`
    : `/${mode}`;

  return <Link className={className} href={href}>{children}</Link>;
}
