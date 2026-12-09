"use client";

import Image from "next/image";
import Link from "next/link";
import { Phone } from "lucide-react";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { categoryNavigation, policyNavigation } from "@/data/navigation";
import { brand } from "@/lib/brand";

function StoreFooterContent({ isHomePage }: { isHomePage: boolean }) {
  const footerColors = isHomePage
    ? "bg-card text-card-foreground"
    : "bg-brand-burgundy text-white";
  const headingColor = isHomePage ? "text-foreground" : "text-white";
  const secondaryTextColor = isHomePage ? "text-muted-foreground" : "text-white/75";
  const linkHoverColor = isHomePage
    ? "hover:text-primary"
    : "hover:text-brand-champagne";

  return (
    <footer
      className={`relative rounded-t-[22px] border-x border-t border-border ${footerColors}`}
    >
      <div className="mx-auto grid max-w-4xl grid-cols-2 gap-x-6 gap-y-5 px-4 pt-8 pb-6 sm:gap-x-10 sm:px-6 lg:px-8">
        <div className="space-y-4">
          <div>
            <Link
              href="/"
              aria-label={`${brand.name} Boutique home`}
              className="inline-block rounded-sm transition-opacity hover:opacity-80"
            >
              {isHomePage ? (
                <Image
                  src="/images/priya-boutique-logo.png"
                  alt="PRIYA Boutique"
                  width={760}
                  height={450}
                  className="h-auto w-20 sm:w-24"
                />
              ) : (
                <span className="font-heading text-xl tracking-[0.18em] text-white">
                  PRIYA
                </span>
              )}
            </Link>
            <p className={`mt-1.5 max-w-xs text-xs leading-5 ${secondaryTextColor}`}>
              Crafted to be rembered....
            </p>
          </div>

          <nav aria-label="Shop categories">
            <h2 className={`text-xs font-semibold ${headingColor}`}>Explore</h2>
            <ul className="mt-2 space-y-1.5 text-xs">
              <li>
                <Link
                  href="/new-arrivals"
                  className={`rounded-sm ${secondaryTextColor} transition-colors ${linkHoverColor}`}
                >
                  New arrivals
                </Link>
              </li>
              {categoryNavigation.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`rounded-sm ${secondaryTextColor} transition-colors ${linkHoverColor}`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="space-y-10">
          <div>
            <h2 className={`text-xs font-semibold ${headingColor}`}>Stay connected</h2>
            <div
              role="img"
              aria-label="Instagram, WhatsApp, and phone"
              className="mt-2 flex items-center gap-2 text-brand-burgundy"
            >
              <span className="grid size-8 place-items-center rounded-full bg-brand-beige/60">
                <svg
                  aria-hidden="true"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  viewBox="0 0 24 24"
                >
                  <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.8" r="0.8" fill="currentColor" stroke="none" />
                </svg>
              </span>
              <span className="grid size-8 place-items-center rounded-full bg-brand-beige/60">
                <svg
                  aria-hidden="true"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.5"
                  viewBox="0 0 24 24"
                >
                  <path d="M20.2 11.7a8.2 8.2 0 0 1-12.1 7.2L3.5 20l1.2-4.4a8.2 8.2 0 1 1 15.5-3.9Z" />
                  <path d="M8.8 8.5c.3-.6.6-.6.9-.6h.4c.2 0 .4.1.5.4l.7 1.7c.1.2.1.4-.1.6l-.5.6c-.2.2-.2.4-.1.6.4.7 1 1.3 1.7 1.7.2.1.4.1.6-.1l.6-.7c.2-.2.4-.2.6-.1l1.6.8c.3.1.4.3.4.5 0 .3-.2 1.2-.8 1.6-.5.4-1.1.6-1.8.4-1-.2-2.2-.8-3.4-1.9-1-.9-1.7-2.1-1.9-3.1-.2-.9.1-1.7.6-2.4Z" />
                </svg>
              </span>
              <span className="grid size-8 place-items-center rounded-full bg-brand-beige/60">
                <Phone aria-hidden="true" className="size-4" />
              </span>
            </div>
          </div>

          <nav aria-label="Customer support">
            <h2 className={`text-xs font-semibold ${headingColor}`}>Customer care</h2>
            <ul className="mt-2 space-y-1.5 text-xs">
              <li>
                <Link
                  href="/contact"
                  className={`rounded-sm ${secondaryTextColor} transition-colors ${linkHoverColor}`}
                >
                  Contact us
                </Link>
              </li>
              {policyNavigation.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`rounded-sm ${secondaryTextColor} transition-colors ${linkHoverColor}`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>

      <div className={`border-t ${isHomePage ? "border-border" : "border-white/25"}`}>
        <p className={`mx-auto max-w-4xl px-4 py-3 text-[10px] ${secondaryTextColor} sm:px-6 lg:px-8`}>
          © {brand.name} Boutique
        </p>
      </div>
    </footer>
  );
}

function PathAwareStoreFooter() {
  const pathname = usePathname();
  return <StoreFooterContent isHomePage={pathname === "/"} />;
}

export function StoreFooter() {
  return (
    <Suspense fallback={<StoreFooterContent isHomePage={false} />}>
      <PathAwareStoreFooter />
    </Suspense>
  );
}
