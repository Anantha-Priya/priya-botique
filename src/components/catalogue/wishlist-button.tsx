"use client";

import { Heart } from "lucide-react";
import { useState } from "react";
import { useAuthRequired } from "@/components/auth/auth-required-provider";
import { useWishlistStore } from "@/stores/wishlist-store";
import { useIsClient } from "@/hooks/use-is-client";
import { cn } from "@/lib/utils";
import type { WishlistItem } from "@/types/wishlist";

interface WishlistButtonProps {
  item: Omit<WishlistItem, "addedAt">;
  className?: string;
  showText?: boolean;
  size?: "sm" | "md" | "lg";
}

export function WishlistButton({
  item,
  className,
  showText = false,
  size = "md",
}: WishlistButtonProps) {
  const { requireAuthentication } = useAuthRequired();
  const isClient = useIsClient();
  const toggleItem = useWishlistStore((state) => state.toggleItem);
  const isInWishlist = useWishlistStore((state) => state.isInWishlist(item.productId));
  const [heartBurstId, setHeartBurstId] = useState(0);

  const active = isClient && isInWishlist;

  const iconSizes = {
    sm: "size-4",
    md: "size-5",
    lg: "size-5",
  };

  async function handleClick(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (!(await requireAuthentication(`/products/${item.productSlug}`))) return;
    if (!isInWishlist) setHeartBurstId((current) => current + 1);
    if (toggleItem(item)) {
      window.dispatchEvent(new Event("priya:wishlist-item-added"));
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={active ? `Remove ${item.productName} from favourites` : `Add ${item.productName} to favourites`}
      aria-pressed={active}
      className={cn(
        "relative inline-flex items-center justify-center gap-2 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        showText
          ? "min-h-12 border border-border bg-white px-5 text-sm font-medium hover:bg-secondary"
          : "size-10 bg-white/90 text-foreground shadow-sm hover:bg-white hover:text-brand-burgundy",
        active && !showText && "text-brand-burgundy",
        className,
      )}
    >
      <Heart
        aria-hidden="true"
        className={cn(
          iconSizes[size],
          "transition-colors",
          active && "fill-brand-burgundy text-brand-burgundy",
        )}
      />
      {showText ? (
        <span>Favourites</span>
      ) : null}
      {heartBurstId > 0 ? (
        <span key={heartBurstId} aria-hidden="true" className="wishlist-heart-burst">
          {Array.from({ length: 10 }, (_, index) => (
            <Heart key={index} className="wishlist-heart-particle" />
          ))}
        </span>
      ) : null}
    </button>
  );
}
