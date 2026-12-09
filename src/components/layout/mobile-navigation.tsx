"use client";

import { ChevronDown, Menu, UserRound } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { NavigationLink } from "@/components/layout/navigation-link";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  categoryNavigation,
  primaryNavigation,
  utilityNavigation,
} from "@/data/navigation";
import { brand } from "@/lib/brand";
import { useCartStore } from "@/stores/cart-store";
import { useWishlistStore } from "@/stores/wishlist-store";
import { useIsClient } from "@/hooks/use-is-client";
import { useAuthRequired } from "@/components/auth/auth-required-provider";

function UtilityIcon({ label }: { label: string }) {
  const commonProps = {
    "aria-hidden": true as const,
    className: "size-[18px] shrink-0",
    fill: "none",
    stroke: "currentColor",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    strokeWidth: 1.35,
    viewBox: "0 0 24 24",
  };

  switch (label) {
    case "Search":
      return (
        <svg {...commonProps}>
          <circle cx="10.8" cy="10.8" r="6.8" />
          <path d="m16 16 4.2 4.2" />
        </svg>
      );
    case "My account":
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="7.5" r="3.5" />
          <path d="M5 20v-1.5a7 7 0 0 1 14 0V20" />
        </svg>
      );
    case "Wishlist":
      return (
        <svg {...commonProps}>
          <path d="M20.4 8.8c0 4.2-8.4 10-8.4 10s-8.4-5.8-8.4-10A4.4 4.4 0 0 1 12 6.1a4.4 4.4 0 0 1 8.4 2.7Z" />
        </svg>
      );
    case "Cart":
      return (
        <svg {...commonProps}>
          <path d="M5 8h14l1 12H4L5 8Z" />
          <path d="M9 9V6a3 3 0 0 1 6 0v3" />
        </svg>
      );
    default:
      return null;
  }
}

export function MobileNavigation({ isAdmin = false }: { isAdmin?: boolean }) {
  const router = useRouter();
  const { isAuthenticated, isAuthReady, requireAuthentication } = useAuthRequired();
  const [open, setOpen] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false);
  const isClient = useIsClient();
  const cartCount = useCartStore((state) => state.getTotalItems());
  const wishlistCount = useWishlistStore((state) => state.getTotalItems());

  const closeMenu = () => setOpen(false);
  const visibleCartCount =
    isClient && isAuthenticated ? cartCount : 0;

  return (
    <div className="xl:hidden">
      {isAuthReady && !isAuthenticated ? (
        <Link
          href="/login"
          aria-label="Sign in or create account"
          className="inline-flex size-11 items-center justify-center rounded-full text-foreground transition-colors hover:bg-secondary hover:text-primary"
        >
          <UserRound aria-hidden="true" className="size-5" />
        </Link>
      ) : (
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label="Open navigation menu"
            >
              <Menu aria-hidden="true" className="size-5" />
            </Button>
          }
        />
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-[min(75vw,20rem)] max-w-[calc(100vw-2rem)] gap-0 overflow-y-auto border-y border-r border-l-0 border-[#8A1538] bg-[radial-gradient(ellipse_at_top_left,rgba(255,255,255,0.55),transparent_48%),linear-gradient(180deg,#F2E8CD_0%,#E6D6AD_52%,#F1E6C6_100%)] shadow-[2px_0_18px_rgba(138,21,56,0.22)]"
        >
          <SheetClose
            aria-label="Close navigation menu"
            className="group absolute top-5 right-5 z-30 flex size-9 items-center justify-center rounded-full text-[#6E0D25] transition-colors hover:bg-[#8A1538]/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8A1538]"
          >
            <svg
              aria-hidden="true"
              className="size-5 transition-transform duration-300 ease-out group-hover:rotate-90"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="1.5"
              viewBox="0 0 24 24"
            >
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </SheetClose>

          <SheetHeader className="border-b border-[#8A1538]/20 px-7 pt-5 pb-3">
            <SheetTitle className="sr-only">
              {brand.name}
            </SheetTitle>
            <Link
              href="/"
              aria-label={`${brand.name} Boutique home`}
              onClick={closeMenu}
              className="w-fit rounded-sm transition-opacity hover:opacity-80"
            >
              <Image
                src="/images/priya-boutique-logo.png"
                alt=""
                width={760}
                height={450}
                className="h-auto w-24"
              />
            </Link>
            <SheetDescription className="sr-only">
              Browse PRIYA Boutique
            </SheetDescription>
          </SheetHeader>

          <nav
            aria-label="Mobile primary navigation"
            className="px-5 pt-6 pb-5"
          >
            <ul className="space-y-1">
              <li>
                <button
                  type="button"
                  aria-expanded={productsOpen}
                  aria-controls="mobile-products-submenu"
                  onClick={() => setProductsOpen((previous) => !previous)}
                  className="flex min-h-12 w-full items-center justify-between rounded-sm px-1 text-left font-heading text-lg font-medium text-foreground transition-colors hover:text-[#8A1538] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8A1538]"
                >
                  <span>Products</span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`size-4 transition-transform duration-[280ms] ease-in-out ${
                      productsOpen ? "rotate-180 text-[#8A1538]" : ""
                    }`}
                  />
                </button>
                <div
                  id="mobile-products-submenu"
                  aria-hidden={!productsOpen}
                  className={`grid transition-[grid-template-rows] duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    productsOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                  }`}
                >
                  <div className="min-h-0 overflow-hidden">
                    <ul
                      className={`mb-3 ml-1 space-y-1 border-l border-[#8A1538] pl-5 transition-[opacity,transform] duration-300 ease-out ${
                        productsOpen
                          ? "translate-y-0 opacity-100"
                          : "-translate-y-1 opacity-0"
                      }`}
                    >
                      {categoryNavigation.map((item) => (
                        <li key={item.href}>
                          <NavigationLink
                            href={item.href}
                            label={item.label}
                            dazzleText
                            tabIndex={productsOpen ? 0 : -1}
                            className="group flex min-h-12 items-center font-heading text-base text-[#4D423E] transition-colors hover:text-[#8A1538] focus-visible:text-[#8A1538] aria-[current=page]:text-[#8A1538]"
                            onClick={closeMenu}
                          />
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </li>
              {primaryNavigation.map((item) => (
                <li key={item.href}>
                  <NavigationLink
                    {...item}
                    className="flex min-h-12 items-center rounded-sm px-1 font-heading text-lg font-medium text-foreground transition-colors hover:text-[#8A1538] aria-[current=page]:text-[#8A1538]"
                    onClick={closeMenu}
                  />
                </li>
              ))}
            </ul>
          </nav>

          <div className="mx-5 border-t border-[#8A1538]/20 pt-5">
            <nav aria-label="Account and shopping">
              <ul className="space-y-1">
                {utilityNavigation.map((item) => {
                  const badge =
                    item.label === "Cart"
                      ? visibleCartCount
                      : isClient && isAuthenticated && item.label === "Wishlist"
                        ? wishlistCount
                        : 0;

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        prefetch={
                          item.href === "/cart" || item.href === "/wishlist"
                            ? false
                            : undefined
                        }
                        className="flex min-h-11 items-center justify-between rounded-sm px-1 text-base text-[#4D423E] transition-colors hover:text-[#8A1538]"
                        onClick={(event) => {
                          if (
                            item.href === "/cart" ||
                            item.href === "/wishlist"
                          ) {
                            event.preventDefault();
                            closeMenu();
                            void requireAuthentication(item.href).then(
                              (allowed) => {
                                if (allowed) router.push(item.href);
                              },
                            );
                            return;
                          }
                          closeMenu();
                        }}
                      >
                        <span className="flex items-center gap-3">
                          <UtilityIcon label={item.label} />
                          <span>{item.label}</span>
                        </span>
                        {badge > 0 ? (
                          <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-brand-burgundy px-1 text-[10px] font-medium leading-none text-[#FAF7F2]">
                            {badge > 99 ? "99+" : badge}
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
                {isAdmin ? (
                  <li>
                    <Link
                      href="/admin/dashboard"
                      className="flex min-h-11 items-center rounded-sm px-1 text-base text-[#4D423E] transition-colors hover:text-[#8A1538]"
                      onClick={closeMenu}
                    >
                      Admin Dashboard
                    </Link>
                  </li>
                ) : null}
              </ul>
            </nav>
          </div>
        </SheetContent>
      </Sheet>
      )}
    </div>
  );
}
