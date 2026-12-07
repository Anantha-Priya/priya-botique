"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function ResponsiveFilterDetails({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    const syncOpenState = () => {
      if (detailsRef.current) {
        detailsRef.current.open = desktop.matches;
      }
    };

    syncOpenState();
    desktop.addEventListener("change", syncOpenState);
    return () => desktop.removeEventListener("change", syncOpenState);
  }, []);

  return (
    <details ref={detailsRef} className={className}>
      {children}
    </details>
  );
}
