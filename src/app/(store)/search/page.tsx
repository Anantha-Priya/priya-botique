import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";
import { searchProducts } from "@/lib/catalogue";
import { consumeSearchRateLimit } from "@/lib/search-rate-limit";
import { SearchShell } from "@/components/catalogue/search-shell";

export const metadata: Metadata = {
  title: "Search | PRIYA'S BOUTIQUE",
  description: "Search for clothing, jewellery, and accessories.",
};

interface SearchPageProps {
  searchParams: Promise<{ q?: string }>;
}

export default function SearchPage({ searchParams }: SearchPageProps) {
  return (
    <Suspense fallback={<SearchFallback />}>
      <SearchContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SearchContent({ searchParams }: SearchPageProps) {
  const [params, requestHeaders] = await Promise.all([
    searchParams,
    headers(),
  ]);
  const query = (params.q ?? "").trim().slice(0, 200);

  const rateLimit = await consumeSearchRateLimit(requestHeaders);
  if (!rateLimit.allowed) {
    return (
      <SearchShell
        initialResults={[]}
        initialQuery={query}
        recentProducts={[]}
        rateLimitError={{
          message: `Too many search requests. Please wait ${rateLimit.retryAfterSeconds}s and try again.`,
          retryAfterSeconds: rateLimit.retryAfterSeconds,
        }}
      />
    );
  }

  const results = await searchProducts(query, 48);

  return (
    <SearchShell
      initialResults={results}
      initialQuery={query}
      recentProducts={query ? [] : results}
    />
  );
}

function SearchFallback() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 animate-pulse space-y-3">
        <div className="h-3 w-32 rounded bg-brand-beige" />
        <div className="h-10 w-48 rounded bg-brand-beige" />
        <div className="h-4 w-64 rounded bg-brand-beige" />
      </div>
      <div className="mb-10 h-14 rounded-xl bg-brand-beige animate-pulse" />
      <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="min-w-0 animate-pulse space-y-3">
            <div className="aspect-[4/5] rounded-xl bg-brand-beige/80" />
            <div className="h-4 w-3/4 rounded bg-brand-beige" />
            <div className="h-4 w-1/2 rounded bg-brand-beige" />
          </div>
        ))}
      </div>
    </main>
  );
}
