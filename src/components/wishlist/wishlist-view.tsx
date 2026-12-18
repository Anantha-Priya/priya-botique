"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Menu } from "@base-ui/react/menu";
import { EllipsisVertical, Eye, Heart, ShoppingBag, Trash2 } from "lucide-react";
import { CloudinaryImage } from "@/components/cloudinary-image";
import { useAuthRequired } from "@/components/auth/auth-required-provider";
import { getEffectivePrice, getFirstAvailableVariant } from "@/lib/product-selection";
import { useCartStore } from "@/stores/cart-store";
import { useWishlistStore } from "@/stores/wishlist-store";
import { formatINR } from "@/lib/format-currency";
import { useIsClient } from "@/hooks/use-is-client";
import type { ProductDetail } from "@/lib/catalogue";
import type { WishlistItem } from "@/types/wishlist";

export function WishlistView() {
  const isClient = useIsClient();
  const items = useWishlistStore((state) => state.items);
  const removeItem = useWishlistStore((state) => state.removeItem);
  const clearWishlist = useWishlistStore((state) => state.clearWishlist);

  if (!isClient) {
    return (
      <div className="py-20 text-center">
        <p className="text-sm text-muted-foreground">Loading your wishlist...</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl py-16 text-center sm:py-24">
        <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-brand-beige text-brand-burgundy">
          <Heart className="size-10" aria-hidden="true" />
        </div>
        <h1 className="mt-6 font-heading text-3xl font-medium sm:text-4xl">
          Your wishlist is empty
        </h1>
        <p className="mt-3 text-muted-foreground">
          Save items you love as you browse to keep them in one place.
        </p>
        <div className="mt-8">
          <Link
            href="/"
            className="inline-flex min-h-12 items-center justify-center rounded-md bg-brand-burgundy px-8 text-sm font-semibold text-white transition-colors hover:bg-brand-burgundy/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Explore collections
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between border-b border-border pb-4">
        <p className="text-sm text-muted-foreground">
          {items.length} {items.length === 1 ? "saved item" : "saved items"}
        </p>
        <button
          type="button"
          onClick={clearWishlist}
          className="text-xs font-medium text-muted-foreground transition-colors hover:text-red-700 underline"
        >
          Clear all
        </button>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((item) => (
          <WishlistProductCard
            key={item.productId}
            item={item}
            onRemove={() => removeItem(item.productId)}
          />
        ))}
      </div>
    </div>
  );
}

function WishlistProductCard({
  item,
  onRemove,
}: {
  item: WishlistItem;
  onRemove: () => void;
}) {
  const { requireAuthentication } = useAuthRequired();
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);
  const [isAdding, setIsAdding] = useState(false);
  const [stockStatus, setStockStatus] = useState<
    "checking" | "in-stock" | "out-of-stock" | "unavailable" | "error"
  >("checking");
  const [message, setMessage] = useState("");
  const isInStock = stockStatus === "in-stock";

  useEffect(() => {
    const controller = new AbortController();

    async function checkStock() {
      try {
        const response = await fetch(
          `/api/catalogue/products/${encodeURIComponent(item.productSlug)}`,
          { signal: controller.signal },
        );
        if (response.status === 404) {
          setStockStatus("unavailable");
          return;
        }
        if (!response.ok) {
          throw new Error(`Product request failed with status ${response.status}.`);
        }

        const product = (await response.json()) as ProductDetail;
        setStockStatus(
          getFirstAvailableVariant(product.product_variants)
            ? "in-stock"
            : "out-of-stock",
        );
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        console.error("Unable to check wishlist product stock.", error);
        setStockStatus("error");
        setMessage("Unable to check stock. Please refresh and try again.");
      }
    }

    void checkStock();
    return () => controller.abort();
  }, [item.productSlug]);

  async function handleAddToCart() {
    if (stockStatus !== "in-stock") return;
    if (!(await requireAuthentication("/wishlist"))) return;

    setIsAdding(true);
    setMessage("");

    try {
      const response = await fetch(
        `/api/catalogue/products/${encodeURIComponent(item.productSlug)}`,
      );
      if (response.status === 404) {
        setStockStatus("unavailable");
        setMessage("This product is no longer available.");
        return;
      }
      if (!response.ok) {
        throw new Error(`Product request failed with status ${response.status}.`);
      }

      const product = (await response.json()) as ProductDetail;
      const variant = getFirstAvailableVariant(product.product_variants);
      if (!variant) {
        setStockStatus("out-of-stock");
        return;
      }

      const feedback = addItem({
        productId: product.id,
        productSlug: product.slug,
        productName: product.name,
        categoryName: product.categories.name,
        imageUrl: item.imageUrl,
        imageAlt: item.imageAlt,
        variantId: variant.id,
        selectedSize: variant.size,
        selectedColor: variant.color,
        selectedAttributes: Object.fromEntries(
          Object.entries(variant.attributes).map(([key, value]) => [key, String(value)]),
        ),
        unitPrice: getEffectivePrice(product.base_price, variant),
        quantity: 1,
        stockLimit: variant.stock_quantity,
      });

      setMessage(feedback.message);
      if (feedback.success) {
        window.dispatchEvent(new Event("priya:cart-item-added"));
      }
    } catch (error) {
      console.error("Unable to add wishlist product to cart.", error);
      setMessage("Unable to add this product right now. Please try again.");
    } finally {
      setIsAdding(false);
    }
  }

  return (
    <article className="group relative flex flex-col justify-between">
      <div>
        <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-brand-beige">
          <Link
            href={`/products/${item.productSlug}`}
            className="absolute inset-0"
          >
            {item.imageUrl ? (
              <CloudinaryImage
                src={item.imageUrl}
                alt={item.imageAlt || item.productName}
                fill
                sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
                className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
            ) : (
              <div className="grid size-full place-items-center text-xs text-muted-foreground">
                PRIYA
              </div>
            )}
          </Link>

          {stockStatus === "out-of-stock" ? (
            <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1 text-xs font-medium text-foreground">
              Out of stock
            </span>
          ) : stockStatus === "unavailable" ? (
            <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1 text-xs font-medium text-foreground">
              Unavailable
            </span>
          ) : null}
        </div>

        <div className="pt-3">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            {item.categoryName}
          </p>
          <h2 className="mt-1 font-heading text-base font-medium">
            <Link
              href={`/products/${item.productSlug}`}
              className="transition-colors hover:text-brand-burgundy"
            >
              {item.productName}
            </Link>
          </h2>
          <p className="mt-1 text-sm font-semibold text-brand-burgundy sm:text-base">
            {formatINR(item.basePrice)}
          </p>
        </div>
      </div>

      <div className="mt-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!isInStock || isAdding}
            className={`inline-flex min-h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md px-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-70 sm:px-3 ${
              isInStock
                ? "bg-brand-burgundy text-white hover:bg-brand-burgundy/90"
                : "bg-secondary text-muted-foreground"
            }`}
          >
            {isInStock ? (
              <ShoppingBag aria-hidden="true" className="size-3.5 shrink-0" />
            ) : null}
            {isAdding
              ? "Adding..."
              : stockStatus === "checking"
                ? "Checking..."
                : stockStatus === "in-stock"
                  ? "Add to cart"
                  : stockStatus === "unavailable"
                    ? "Unavailable"
                    : stockStatus === "error"
                      ? "Stock unavailable"
                      : "Out of stock"}
          </button>

          <Menu.Root>
            <Menu.Trigger
              type="button"
              aria-label={`More options for ${item.productName}`}
              className="grid size-10 shrink-0 place-items-center rounded-md border border-border bg-card text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <EllipsisVertical aria-hidden="true" className="size-4" />
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Positioner side="top" align="end" sideOffset={6} className="z-50 outline-none">
                <Menu.Popup className="min-w-36 rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-lg outline-none">
                  <Menu.Item
                    onClick={() => router.push(`/products/${item.productSlug}`)}
                    className="flex min-h-9 items-center gap-2 rounded px-3 text-xs outline-none hover:bg-secondary data-[highlighted]:bg-secondary"
                  >
                    <Eye aria-hidden="true" className="size-3.5" />
                    View details
                  </Menu.Item>
                  <Menu.Item
                    onClick={onRemove}
                    className="flex min-h-9 w-full items-center gap-2 rounded px-3 text-left text-xs text-red-700 outline-none hover:bg-red-50 data-[highlighted]:bg-red-50"
                  >
                    <Trash2 aria-hidden="true" className="size-3.5" />
                    Delete
                  </Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
        </div>

        {message ? (
          <p role="status" className="mt-2 text-xs text-muted-foreground">
            {message}
          </p>
        ) : null}
      </div>
    </article>
  );
}
