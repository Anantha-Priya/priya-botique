"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { buildCatalogueHref } from "@/lib/catalogue-filters";
import type { CatalogueFilters } from "@/lib/catalogue-filters";

interface CatalogueSortSelectProps {
  pathname: string;
  filters: CatalogueFilters;
}

const sortOptions = [
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
] as const;

export function CatalogueSortSelect({ pathname, filters }: CatalogueSortSelectProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const selectedOption = sortOptions.find((option) => option.value === filters.sort) ?? sortOptions[0];

  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !dropdownRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  function chooseSort(value: CatalogueFilters["sort"]) {
    setIsOpen(false);
    if (value !== filters.sort) {
      router.push(buildCatalogueHref(pathname, { ...filters, sort: value }, 1));
    }
  }

  function handleMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const buttons = menuRef.current?.querySelectorAll<HTMLButtonElement>(
      '[role="menuitemradio"]',
    );
    if (!buttons?.length) return;

    if (event.key === "Escape") {
      event.preventDefault();
      setIsOpen(false);
      triggerRef.current?.focus();
      return;
    }

    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();

    const currentIndex = Array.from(buttons).indexOf(
      document.activeElement as HTMLButtonElement,
    );
    const nextIndex = event.key === "Home"
      ? 0
      : event.key === "End"
        ? buttons.length - 1
        : (currentIndex + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length;
    buttons[nextIndex]?.focus();
  }

  return (
    <div className="flex items-center gap-2">
      <span className="whitespace-nowrap text-sm text-muted-foreground">
        Sort by:
      </span>
      <div ref={dropdownRef} className="relative">
        <button
          ref={triggerRef}
          type="button"
          aria-haspopup="menu"
          aria-expanded={isOpen}
          aria-label={`Sort by: ${selectedOption.label}`}
          onClick={() => setIsOpen((open) => !open)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" && !isOpen) {
              event.preventDefault();
              setIsOpen(true);
              requestAnimationFrame(() =>
                menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitemradio"]')?.focus(),
              );
            }
          }}
          className={`inline-flex h-10 min-w-28 items-center justify-between gap-3 rounded-xl border bg-white px-3 text-sm text-foreground shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-burgundy ${
            isOpen
              ? "border-brand-burgundy ring-2 ring-brand-burgundy/15"
              : "border-brand-burgundy/35 hover:border-brand-burgundy"
          }`}
        >
          <span>{selectedOption.label}</span>
          <ChevronDown
            aria-hidden="true"
            className={`size-4 shrink-0 text-brand-burgundy transition-transform ${isOpen ? "rotate-180" : ""}`}
          />
        </button>

        {isOpen ? (
          <div
            ref={menuRef}
            role="menu"
            aria-label="Sort products"
            onKeyDown={handleMenuKeyDown}
            className="absolute right-0 top-full z-40 mt-2 w-max min-w-full max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-brand-burgundy/30 bg-white p-1.5 shadow-xl shadow-brand-burgundy/15"
          >
            {sortOptions.map((option) => {
              const isSelected = option.value === filters.sort;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isSelected}
                  onClick={() => chooseSort(option.value)}
                  className={`block w-full rounded-lg px-4 py-2.5 text-left text-sm transition-colors ${
                    isSelected
                      ? "bg-gradient-to-r from-brand-burgundy via-brand-burgundy to-[#8A4352] font-semibold text-white shadow-sm"
                      : "text-foreground hover:bg-brand-beige/70"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}
