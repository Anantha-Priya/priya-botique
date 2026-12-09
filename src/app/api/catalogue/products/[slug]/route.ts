import { NextResponse } from "next/server";
import { getActiveProduct } from "@/lib/catalogue";

interface ProductRouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(
  _request: Request,
  { params }: ProductRouteContext,
) {
  const { slug } = await params;

  if (!slug || slug.length > 220) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  try {
    const product = await getActiveProduct(slug);
    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    return NextResponse.json(product);
  } catch (error) {
    console.error("Unable to load product details for wishlist quick add.", error);
    return NextResponse.json(
      { error: "Unable to load this product right now. Please try again." },
      { status: 500 },
    );
  }
}
