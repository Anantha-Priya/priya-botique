"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, ShoppingBag, Sparkles, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { useCartStore } from "@/stores/cart-store";
import { useWishlistStore } from "@/stores/wishlist-store";
import { MobileNavigation } from "@/components/layout/mobile-navigation";
import { CatalogueSearch } from "@/components/catalogue/catalogue-search";
import { useIsClient } from "@/hooks/use-is-client";
import { useAuthRequired } from "@/components/auth/auth-required-provider";

function NavbarSparkleBurst() {
  return (
    <span aria-hidden="true" className="navbar-sparkle-burst">
      <Sparkles className="navbar-sparkle navbar-sparkle-one" />
      <Sparkles className="navbar-sparkle navbar-sparkle-two" />
      <Sparkles className="navbar-sparkle navbar-sparkle-three" />
    </span>
  );
}

export function HeaderUtilityActions({ isAdmin }: { isAdmin: boolean }) {
  const router = useRouter();
  const { isAuthenticated, isAuthReady, requireAuthentication } = useAuthRequired();
  const isClient = useIsClient();
  const cartItemsCount = useCartStore((state) => state.getTotalItems());
  const wishlistItemsCount = useWishlistStore((state) => state.getTotalItems());
  const [cartSparkleId, setCartSparkleId] = useState(0);
  const [wishlistSparkleId, setWishlistSparkleId] = useState(0);

  const cartCount = isClient && isAuthenticated ? cartItemsCount : 0;
  const wishlistCount = isClient && isAuthenticated ? wishlistItemsCount : 0;

  useEffect(() => {
    const handleCartItemAdded = () =>
      setCartSparkleId((current) => current + 1);
    const handleWishlistItemAdded = () =>
      setWishlistSparkleId((current) => current + 1);

    window.addEventListener("priya:cart-item-added", handleCartItemAdded);
    window.addEventListener(
      "priya:wishlist-item-added",
      handleWishlistItemAdded,
    );
    return () => {
      window.removeEventListener("priya:cart-item-added", handleCartItemAdded);
      window.removeEventListener(
        "priya:wishlist-item-added",
        handleWishlistItemAdded,
      );
    };
  }, []);

  async function openPrivatePage(event: React.MouseEvent, path: "/cart" | "/wishlist") {
    event.preventDefault();
    if (await requireAuthentication(path)) router.push(path);
  }

  return (
    <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
      <CatalogueSearch />

      {/* Account */}
      <Link
        href={isAuthReady && !isAuthenticated ? "/login" : "/account"}
        aria-label={
          isAuthReady && !isAuthenticated ? "Sign in or create account" : "My account"
        }
        className={`hidden size-11 items-center justify-center rounded-full text-foreground transition-colors hover:bg-secondary hover:text-primary ${
          isAuthReady && !isAuthenticated ? "xl:inline-flex" : "sm:inline-flex"
        }`}
      >
        <UserRound aria-hidden="true" className="size-5" />
      </Link>

      {/* Wishlist */}
      <Link
        href="/wishlist"
        prefetch={false}
        onClick={(event) => void openPrivatePage(event, "/wishlist")}
        aria-label={`Wishlist (${wishlistCount} ${wishlistCount === 1 ? "item" : "items"})`}
        className="relative inline-flex size-11 items-center justify-center rounded-full text-foreground transition-colors hover:bg-secondary hover:text-primary"
      >
        <span className="relative grid place-items-center">
          <Heart aria-hidden="true" className="size-5" />
          {wishlistSparkleId > 0 ? (
            <NavbarSparkleBurst key={wishlistSparkleId} />
          ) : null}
        </span>
        {wishlistCount > 0 ? (
          <span
            aria-hidden="true"
            className="absolute top-1 right-1 flex size-4 items-center justify-center rounded-full bg-brand-burgundy text-[0.5rem] font-bold text-white"
          >
            {wishlistCount > 99 ? "99+" : wishlistCount}
          </span>
        ) : null}
      </Link>

      {/* Shopping bag / Cart */}
      <Link
        href="/cart"
        prefetch={false}
        onClick={(event) => void openPrivatePage(event, "/cart")}
        aria-label={`Cart (${cartCount} ${cartCount === 1 ? "item" : "items"})`}
        className="relative inline-flex size-11 items-center justify-center rounded-full text-foreground transition-colors hover:bg-secondary hover:text-primary"
      >
        <span className="relative grid place-items-center">
          <ShoppingBag aria-hidden="true" className="size-5" />
          {cartSparkleId > 0 ? (
            <NavbarSparkleBurst key={cartSparkleId} />
          ) : null}
        </span>
        {cartCount > 0 ? (
          <span
            aria-hidden="true"
            className="absolute top-1 right-1 flex size-4 items-center justify-center rounded-full bg-brand-burgundy text-[0.5rem] font-bold text-white"
          >
            {cartCount > 99 ? "99+" : cartCount}
          </span>
        ) : null}
      </Link>

      {/* Mobile Drawer */}
      <MobileNavigation isAdmin={isAdmin} />
    </div>
  );
}
