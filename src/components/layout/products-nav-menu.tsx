"use client";

import { ArrowRight, ChevronDown, Gem, Shirt, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useRef, useState } from "react";
import { categoryNavigation } from "@/data/navigation";
import { cn } from "@/lib/utils";

const CATEGORY_META: Record<
  string,
  { subtitle: string; icon: typeof Shirt }
> = {
  "/category/clothing": {
    subtitle: "Sarees, lehengas & kurtis",
    icon: Shirt,
  },
  "/category/jewellery": {
    subtitle: "Necklaces, jhumkas & bridal sets",
    icon: Gem,
  },
  "/category/accessories": {
    subtitle: "Clutches, potlis & stoles",
    icon: Sparkles,
  },
};

function ProductsNavTrigger({
  open,
  isCategoryActive,
  onToggle,
}: {
  open: boolean;
  isCategoryActive: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-haspopup="menu"
      onClick={onToggle}
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-sm py-2 transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring",
        (isCategoryActive || open) && "text-primary",
      )}
    >
      <span>Products</span>
      <ChevronDown
        aria-hidden="true"
        className={cn(
          "size-3.5 transition-transform duration-200 ease-out",
          open && "rotate-180",
        )}
      />
    </button>
  );
}

function PathAwareProductsNavMenu() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isCategoryActive = categoryNavigation.some(
    (item) => pathname === item.href || pathname?.startsWith(`${item.href}/`),
  );

  function handleMouseEnter() {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setOpen(true);
  }

  function handleMouseLeave() {
    closeTimeoutRef.current = setTimeout(() => {
      setOpen(false);
    }, 140);
  }

  return (
    <div
      className="relative"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
    >
      <ProductsNavTrigger
        open={open}
        isCategoryActive={isCategoryActive}
        onToggle={() => setOpen((prev) => !prev)}
      />

      <div
        role="menu"
        aria-label="Product categories"
        aria-hidden={!open}
        className={cn(
          "absolute top-full left-0 z-50 w-76 pt-2 transition-all duration-200 ease-out origin-top-left",
          open
            ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
            : "pointer-events-none -translate-y-2 scale-[0.97] opacity-0",
        )}
      >
        <div className="overflow-hidden rounded-2xl border border-brand-champagne/45 bg-background/95 shadow-xl backdrop-blur-md">
          <div className="h-0.5 w-full bg-gradient-to-r from-brand-burgundy via-brand-champagne to-brand-burgundy" />

          <div className="px-4 pt-3.5 pb-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-brand-burgundy/80">
              Explore Collections
            </p>
          </div>

          <ul className="space-y-1 px-2 pb-2.5">
            {categoryNavigation.map((item, index) => {
              const isItemActive =
                pathname === item.href ||
                pathname?.startsWith(`${item.href}/`);
              const meta = CATEGORY_META[item.href];
              const Icon = meta?.icon ?? Sparkles;

              return (
                <li
                  key={item.href}
                  role="none"
                  style={{
                    transitionDelay: open ? `${index * 35}ms` : "0ms",
                  }}
                  className={cn(
                    "transition-all duration-200 ease-out",
                    open
                      ? "translate-y-0 opacity-100"
                      : "-translate-y-1 opacity-0",
                  )}
                >
                  <Link
                    href={item.href}
                    prefetch={true}
                    role="menuitem"
                    tabIndex={open ? 0 : -1}
                    aria-current={isItemActive ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "group flex items-center gap-3.5 rounded-xl px-3 py-2.5 transition-all duration-150 hover:bg-brand-beige/70",
                      isItemActive && "bg-brand-beige/80",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-lg border border-brand-champagne/30 transition-colors duration-150",
                        isItemActive
                          ? "bg-brand-burgundy text-white"
                          : "bg-brand-beige/70 text-brand-burgundy group-hover:bg-brand-burgundy group-hover:text-white",
                      )}
                    >
                      <Icon aria-hidden="true" className="size-4" />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          "dazzle-text block font-heading text-base font-medium leading-tight transition-colors group-hover:text-brand-burgundy",
                          isItemActive
                            ? "text-brand-burgundy"
                            : "text-foreground",
                        )}
                      >
                        {item.label}
                      </span>
                      {meta?.subtitle ? (
                        <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                          {meta.subtitle}
                        </span>
                      ) : null}
                    </span>

                    <ArrowRight
                      aria-hidden="true"
                      className={cn(
                        "size-4 shrink-0 text-brand-burgundy transition-all duration-150",
                        isItemActive
                          ? "translate-x-0 opacity-100"
                          : "-translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-100",
                      )}
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function ProductsNavMenu() {
  return (
    <Suspense
      fallback={
        <span className="inline-flex items-center gap-1 whitespace-nowrap py-2">
          <span>Products</span>
          <ChevronDown aria-hidden="true" className="size-3.5" />
        </span>
      }
    >
      <PathAwareProductsNavMenu />
    </Suspense>
  );
}
