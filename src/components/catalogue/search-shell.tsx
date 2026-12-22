"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Search, X, Loader2 } from "lucide-react";
import { ProductCard } from "@/components/catalogue/product-card";
import type { CatalogueProduct } from "@/lib/catalogue";

interface SearchShellProps {
  initialResults: CatalogueProduct[];
  initialQuery: string;
  recentProducts: CatalogueProduct[];
  rateLimitError?: {
    message: string;
    retryAfterSeconds: number;
  } | null;
}

export function SearchShell({
  initialResults,
  initialQuery,
  recentProducts,
  rateLimitError = null,
}: SearchShellProps) {
  const router = useRouter();
  const [inputValue, setInputValue] = useState(initialQuery);
  const [isLoading, setIsLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestQueryRef = useRef(initialQuery);
  const pendingQueryRef = useRef<string | null>(null);

  useEffect(() => {
    if (pendingQueryRef.current !== null) {
      if (pendingQueryRef.current === initialQuery) {
        pendingQueryRef.current = null;
        latestQueryRef.current = initialQuery;
        setIsLoading(false);
      }
      return;
    }

    if (latestQueryRef.current !== initialQuery) {
      latestQueryRef.current = initialQuery;
      setInputValue(initialQuery);
    }
    setIsLoading(false);
  }, [initialResults, initialQuery]);

  const handleChange = useCallback(
    (value: string) => {
      setInputValue(value);
      if (debounceRef.current) clearTimeout(debounceRef.current);

      const trimmed = value.trim();
      latestQueryRef.current = trimmed;
      if (trimmed === initialQuery) {
        pendingQueryRef.current = null;
        setIsLoading(false);
        return;
      }

      pendingQueryRef.current = trimmed;
      setIsLoading(true);
      debounceRef.current = setTimeout(() => {
        const url = trimmed
          ? `/search?q=${encodeURIComponent(trimmed)}`
          : `/search`;
        router.push(url);
      }, 350);
    },
    [initialQuery, router],
  );

  const handleClear = useCallback(() => {
    setInputValue("");
    if (debounceRef.current) clearTimeout(debounceRef.current);
    latestQueryRef.current = "";
    pendingQueryRef.current = "";
    setIsLoading(false);
    router.push("/search");
  }, [router]);

  const hasQuery = inputValue.trim().length > 0;
  const isRateLimited = Boolean(rateLimitError);
  const showRecent = !hasQuery && !isRateLimited;
  const showResults = hasQuery && !isLoading && !isRateLimited;
  const hasResults = initialResults.length > 0;

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">

      {/* Search input */}
      <div className="relative mb-10">
        <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-muted-foreground">
          <Search className="h-5 w-5" />
        </span>
        <input
          type="text"
          role="searchbox"
          value={inputValue}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="Search for clothing, jewellery, accessories..."
          autoFocus
          className="w-full min-h-[3.5rem] rounded-xl border border-border bg-background pl-12 pr-12 text-base placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand-burgundy/40 focus:border-brand-burgundy transition-colors"
          aria-label="Search products"
        />
        {isLoading && (
          <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
          </span>
        )}
        {!isLoading && hasQuery && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear search"
            className="absolute inset-y-0 right-4 flex items-center text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Rate limit alert */}
      {isRateLimited && rateLimitError ? (
        <div
          role="alert"
          className="mb-8 rounded-xl border border-destructive/30 bg-destructive/5 px-6 py-5 text-sm text-destructive"
        >
          <p className="font-semibold">{rateLimitError.message}</p>
        </div>
      ) : null}

      {/* Loading skeleton */}
      {isLoading && (
        <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="min-w-0 animate-pulse space-y-3">
              <div className="aspect-[4/5] rounded-xl bg-brand-beige/80" />
              <div className="h-4 w-3/4 rounded bg-brand-beige" />
              <div className="h-4 w-1/2 rounded bg-brand-beige" />
            </div>
          ))}
        </div>
      )}

      {/* Recent products (empty query state) */}
      {showRecent && (
        <section>
          {recentProducts.length > 0 ? (
            <>
              <h2 className="mb-6 font-heading text-xl font-medium text-foreground">
                Recently Added
              </h2>
              <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
                {recentProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </>
          ) : (
            <p className="text-center text-muted-foreground py-16">
              No products are available yet.
            </p>
          )}
        </section>
      )}

      {/* Search results */}
      {showResults && (
        <section>
          {hasResults ? (
            <>
              <p className="mb-6 text-sm text-muted-foreground">
                {initialResults.length === 1
                  ? "1 result found"
                  : `${initialResults.length} results found`}{" "}
                for &ldquo;<span className="font-medium text-foreground">{initialQuery}</span>&rdquo;
              </p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
                {initialResults.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center py-20 text-center">
              <Search className="mb-4 h-12 w-12 text-brand-beige" />
              <h2 className="font-heading text-xl font-medium">
                No products found
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                No products matched &ldquo;
                <span className="font-medium text-foreground">
                  {initialQuery}
                </span>
                &rdquo;. Try a different name or browse a category.
              </p>
              <button
                type="button"
                onClick={handleClear}
                className="mt-6 rounded-lg bg-brand-burgundy px-6 py-2.5 text-sm font-medium text-white hover:bg-brand-burgundy/90 transition-colors"
              >
                Clear search
              </button>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
