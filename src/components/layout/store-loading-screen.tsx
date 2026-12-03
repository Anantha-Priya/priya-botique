"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const MINIMUM_DISPLAY_MS = 700;
const MAXIMUM_DISPLAY_MS = 15_000;

export function StoreLoadingScreen() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const startedAt = Date.now();
    let hideTimer: ReturnType<typeof setTimeout> | undefined;

    const hideWhenReady = () => {
      const remaining = Math.max(
        0,
        MINIMUM_DISPLAY_MS - (Date.now() - startedAt),
      );
      hideTimer = setTimeout(() => setVisible(false), remaining);
    };

    if (document.readyState === "complete") {
      hideWhenReady();
    } else {
      window.addEventListener("load", hideWhenReady, { once: true });
    }

    const failsafe = setTimeout(() => setVisible(false), MAXIMUM_DISPLAY_MS);

    return () => {
      window.removeEventListener("load", hideWhenReady);
      clearTimeout(failsafe);
      if (hideTimer) clearTimeout(hideTimer);
    };
  }, []);

  return (
    <div
      role="status"
      aria-label="Loading Priya Boutique"
      aria-hidden={!visible}
      className={`fixed inset-0 z-[100] grid place-items-center bg-[#f2e3dc] transition-opacity duration-300 ${
        visible ? "opacity-100" : "pointer-events-none opacity-0"
      }`}
    >
      <Image
        src="/images/priya-boutique-logo.png"
        alt="Priya Boutique"
        width={760}
        height={450}
        priority
        className="h-auto w-[min(42vw,390px)] max-h-[45vh] object-contain"
      />
    </div>
  );
}
