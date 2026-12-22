import { NextResponse, type NextRequest } from "next/server";
import { getActiveCategories, searchProducts } from "@/lib/catalogue";
import {
  buildRateLimitHeaders,
  consumeSearchRateLimit,
} from "@/lib/search-rate-limit";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim().slice(0, 200) ?? "";

  try {
    const rateLimit = await consumeSearchRateLimit(request.headers);
    const rateLimitHeaders = buildRateLimitHeaders(rateLimit);

    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error: `Too many search requests. Please wait ${rateLimit.retryAfterSeconds}s and try again.`,
          retryAfter: rateLimit.retryAfterSeconds,
        },
        {
          status: 429,
          headers: rateLimitHeaders,
        },
      );
    }

    if (!query) {
      return NextResponse.json(
        { categories: [], products: [] },
        { headers: rateLimitHeaders },
      );
    }

    const [categories, products] = await Promise.all([
      getActiveCategories(),
      searchProducts(query, 12),
    ]);
    const normalizedQuery = query.toLocaleLowerCase();

    return NextResponse.json(
      {
        categories: categories
          .filter((category) =>
            category.name.toLocaleLowerCase().includes(normalizedQuery),
          )
          .slice(0, 5)
          .map(({ name, slug, description }) => ({ name, slug, description })),
        products,
      },
      { headers: rateLimitHeaders },
    );
  } catch (error) {
    console.error("Unable to load catalogue search results.", error);
    return NextResponse.json(
      { error: "Search is temporarily unavailable. Please try again." },
      { status: 500 },
    );
  }
}
