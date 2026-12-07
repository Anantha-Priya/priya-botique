import Link from "next/link";
import { ImageOff } from "lucide-react";
import { CloudinaryImage } from "@/components/cloudinary-image";
import { WishlistButton } from "@/components/catalogue/wishlist-button";
import { formatINR } from "@/lib/format-currency";
import type { CatalogueProduct } from "@/lib/catalogue";

export function ProductCard({
  product,
  showWishlist = true,
}: {
  product: CatalogueProduct;
  showWishlist?: boolean;
}) {
  const image = [...product.product_images].sort(
    (first, second) =>
      Number(second.is_primary) - Number(first.is_primary) ||
      first.sort_order - second.sort_order,
  )[0];
  const price = Number(product.base_price);
  const compareAt =
    product.compare_at_price !== null && product.compare_at_price !== undefined
      ? Number(product.compare_at_price)
      : null;
  const discountPct =
    compareAt !== null && compareAt > price && price > 0
      ? Math.round(((compareAt - price) / compareAt) * 100)
      : null;
  const inStock = product.product_variants.some(
    (variant) => variant.stock_quantity > 0,
  );

  if (!Number.isFinite(price)) {
    throw new RangeError(`Product ${product.slug} has an invalid price.`);
  }

  return (
    <article className="min-w-0">
      <div className="product-card-touch group relative -m-2 rounded-2xl p-2 transition-all duration-300 ease-out hover:z-20 hover:-translate-y-2.5 hover:scale-[1.025] hover:shadow-[0_18px_38px_-20px_rgba(109,38,59,0.22)]">
        <Link
          href={`/products/${product.slug}`}
          prefetch={false}
          className="block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-brand-beige ring-1 ring-transparent transition-all duration-300 group-hover:ring-brand-champagne">
            {image ? (
              <CloudinaryImage
                src={image.image_url}
                alt={image.alt_text}
                fill
                sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
                className="product-card-touch-image object-cover transition-transform duration-500 ease-out group-hover:scale-[1.14]"
              />
            ) : (
              <div className="flex size-full flex-col items-center justify-center gap-3 text-brand-burgundy/70">
                <ImageOff aria-hidden="true" className="size-8" />
                <span className="text-xs font-medium uppercase tracking-[0.16em]">
                  Image coming soon
                </span>
              </div>
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#3d0e1d]/55 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            />
            {!inStock ? (
              <span className="absolute bottom-3 left-3 z-10 rounded-full bg-white/95 px-3 py-1 text-xs font-medium text-foreground">
                Out of stock
              </span>
            ) : (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-3 bottom-3 z-10 translate-y-2 rounded-full border border-brand-champagne/60 bg-white/95 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-burgundy opacity-0 shadow-sm transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100"
              >
                View Details
              </span>
            )}
          </div>
          <div className="pt-4">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
              {product.categories.name}
            </p>
            <h2 className="mt-1 text-base font-medium leading-6 transition-colors duration-200 group-hover:text-brand-burgundy group-hover:underline sm:text-lg">
              {product.name}
            </h2>
            <div className="mt-2 flex flex-wrap items-baseline gap-2">
              <p className="font-semibold text-brand-burgundy">
                {formatINR(price)}
              </p>
              {compareAt !== null && discountPct !== null ? (
                <>
                  <p className="text-sm text-muted-foreground line-through">
                    {formatINR(compareAt)}
                  </p>
                  <span className="rounded-full bg-brand-burgundy px-2 py-0.5 text-[11px] font-bold text-white">
                    {discountPct}% OFF
                  </span>
                </>
              ) : null}
            </div>
          </div>
        </Link>
        {showWishlist ? (
          <div className="absolute top-3 right-3 z-10">
            <WishlistButton
              item={{
                productId: product.id,
                productSlug: product.slug,
                productName: product.name,
                categoryName: product.categories.name,
                imageUrl: image?.image_url ?? "",
                imageAlt: image?.alt_text ?? product.name,
                basePrice: price,
                inStock,
              }}
              size="sm"
            />
          </div>
        ) : null}
      </div>
    </article>
  );
}
