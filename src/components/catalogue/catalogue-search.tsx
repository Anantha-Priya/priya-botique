"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { ArrowRight, Loader2, Search, X } from "lucide-react";
import { CloudinaryImage } from "@/components/cloudinary-image";
import { formatINR } from "@/lib/format-currency";
import type { CatalogueProduct } from "@/lib/catalogue";

interface SearchCategory {
  name: string;
  slug: string;
  description: string | null;
}

interface SearchResults {
  categories: SearchCategory[];
  products: CatalogueProduct[];
}

const emptyResults: SearchResults = { categories: [], products: [] };

export function CatalogueSearch() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults>(emptyResults);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState(
    "Search is temporarily unavailable. Please try again.",
  );
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const previousFocus = document.activeElement as HTMLElement | null;
    const trigger = triggerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    inputRef.current?.focus();

    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
        'input:not([disabled]), button:not([disabled]), a[href]',
      );
      if (!focusable.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      if (previousFocus?.isConnected) previousFocus.focus();
      else trigger?.focus();
    };
  }, [isOpen]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!isOpen || !trimmed) return;

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/catalogue/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal },
        );
        if (!response.ok) {
          const errorBody = (await response.json().catch(() => null)) as
            | { error?: string }
            | null;
          throw new Error(
            errorBody?.error ||
              "Search is temporarily unavailable. Please try again.",
          );
        }

        const data = (await response.json()) as SearchResults;
        setResults(data);
        setStatus("success");
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        setResults(emptyResults);
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Search is temporarily unavailable. Please try again.",
        );
        setStatus("error");
      }
    }, 250);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [isOpen, query]);

  function closeSearch() {
    setIsOpen(false);
  }

  function openSearch() {
    if (query.trim()) {
      setResults(emptyResults);
      setStatus("loading");
    }
    setIsOpen(true);
  }

  function handleQueryChange(value: string) {
    setQuery(value);
    setResults(emptyResults);
    setStatus(value.trim() ? "loading" : "idle");
  }

  function openFullResults(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    closeSearch();
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label="Search catalogue"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={openSearch}
        className="inline-flex size-11 items-center justify-center rounded-full text-foreground transition-colors hover:bg-secondary hover:text-primary"
      >
        <Search aria-hidden="true" className="size-5" />
      </button>

      {isOpen ? createPortal(
        <div className="fixed inset-0 z-[100]">
          <button
            type="button"
            aria-label="Close search"
            onClick={closeSearch}
            className="absolute inset-0 bg-brand-charcoal/55 backdrop-blur-sm"
          />
          <section
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Search catalogue"
            className="absolute top-8 left-1/2 flex max-h-[calc(100dvh-4rem)] w-[min(620px,calc(100vw-2rem))] -translate-x-1/2 flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <form
              onSubmit={openFullResults}
              className="flex min-h-16 shrink-0 items-center gap-4 border-b border-brand-champagne/40 px-5"
            >
              <Search aria-hidden="true" className="size-5 shrink-0 text-brand-burgundy" />
              <input
                ref={inputRef}
                type="text"
                role="searchbox"
                value={query}
                onChange={(event) => handleQueryChange(event.currentTarget.value)}
                placeholder="Search categories, products (e.g. Kurti, Sarees)..."
                aria-label="Search categories and products"
                className="min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
              />
              <button
                type="button"
                onClick={closeSearch}
                aria-label="Close search"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </form>

            {query.trim() ? (
              <div
                aria-live="polite"
                className="min-h-0 overflow-y-auto overscroll-contain"
              >
                {status === "loading" ? (
                  <div className="flex items-center justify-center gap-2 px-6 py-10 text-sm text-muted-foreground">
                    <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                    Searching products...
                  </div>
                ) : status === "error" ? (
                  <p role="alert" className="px-6 py-10 text-center text-sm text-destructive">
                    {errorMessage}
                  </p>
                ) : status === "success" ? (
                  <>
                    {results.categories.length ? (
                      <section className="border-b border-border/70 px-5 py-4">
                        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-brand-burgundy">
                          Categories
                        </h2>
                        <ul>
                          {results.categories.map((category) => (
                            <li key={category.slug}>
                              <Link
                                href={`/category/${category.slug}`}
                                onClick={closeSearch}
                                className="flex items-center justify-between gap-4 rounded-lg px-2 py-2.5 transition-colors hover:bg-brand-beige/40"
                              >
                                <span>
                                  <span className="block text-sm font-semibold text-foreground">
                                    {category.name}
                                  </span>
                                  {category.description ? (
                                    <span className="mt-0.5 block text-xs text-muted-foreground">
                                      {category.description}
                                    </span>
                                  ) : null}
                                </span>
                                <ArrowRight
                                  aria-hidden="true"
                                  className="size-4 shrink-0 text-muted-foreground"
                                />
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </section>
                    ) : null}

                    {results.products.length ? (
                      <section className="px-5 py-4">
                        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-brand-burgundy">
                          Products
                        </h2>
                        <ul className="divide-y divide-border/60">
                          {results.products.map((product) => {
                            const image = [...product.product_images].sort(
                              (first, second) =>
                                Number(second.is_primary) - Number(first.is_primary) ||
                                first.sort_order - second.sort_order,
                            )[0];

                            return (
                              <li key={product.id}>
                                <Link
                                  href={`/products/${product.slug}`}
                                  onClick={closeSearch}
                                  className="flex items-center gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-brand-beige/40"
                                >
                                  <span className="relative size-12 shrink-0 overflow-hidden rounded-md bg-brand-beige">
                                    {image ? (
                                      <CloudinaryImage
                                        src={image.image_url}
                                        alt={image.alt_text || product.name}
                                        fill
                                        sizes="48px"
                                        className="object-cover"
                                      />
                                    ) : null}
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate text-sm font-semibold text-foreground">
                                      {product.name}
                                    </span>
                                    <span className="mt-0.5 block text-xs text-muted-foreground">
                                      {product.categories.name}
                                    </span>
                                    <span className="mt-1 block text-sm font-semibold text-brand-burgundy">
                                      {formatINR(Number(product.base_price))}
                                    </span>
                                  </span>
                                  <ArrowRight
                                    aria-hidden="true"
                                    className="size-4 shrink-0 text-muted-foreground"
                                  />
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </section>
                    ) : null}

                    {!results.categories.length && !results.products.length ? (
                      <p className="px-6 py-10 text-center text-sm text-muted-foreground">
                        No categories or products matched “{query.trim()}”.
                      </p>
                    ) : null}

                    {results.products.length ? (
                      <div className="border-t border-border/70 px-5 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            const trimmed = query.trim();
                            closeSearch();
                            router.push(`/search?q=${encodeURIComponent(trimmed)}`);
                          }}
                          className="text-sm font-semibold text-brand-burgundy hover:underline"
                        >
                          View all results
                        </button>
                      </div>
                    ) : null}
                  </>
                ) : null}
              </div>
            ) : null}
          </section>
        </div>,
        document.body,
      ) : null}
    </>
  );
}
