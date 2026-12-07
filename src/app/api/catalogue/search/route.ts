import { NextResponse, type NextRequest } from "next/server";
import { getActiveCategories, searchProducts } from "@/lib/catalogue";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim().slice(0, 200) ?? "";
  if (!query) {
    return NextResponse.json({ categories: [], products: [] });
  }

  try {
    const [categories, products] = await Promise.all([
      getActiveCategories(),
      searchProducts(query, 12),
    ]);
    const normalizedQuery = query.toLocaleLowerCase();

    return NextResponse.json({
      categories: categories
        .filter((category) => category.name.toLocaleLowerCase().includes(normalizedQuery))
        .slice(0, 5)
        .map(({ name, slug, description }) => ({ name, slug, description })),
      products,
    });
  } catch (error) {
    console.error("Unable to load catalogue search results.", error);
    return NextResponse.json(
      { error: "Search is temporarily unavailable. Please try again." },
      { status: 500 },
    );
  }
}
