import Link from "next/link";
import Image from "next/image";
import { HeaderUtilityActions } from "@/components/layout/header-utility-actions";
import { NavigationLink } from "@/components/layout/navigation-link";
import { ProductsNavMenu } from "@/components/layout/products-nav-menu";
import { primaryNavigation } from "@/data/navigation";
import { brand } from "@/lib/brand";

export function StoreHeader() {
  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-3 sm:gap-3 sm:px-6 lg:px-8">
        <Link
          href="/"
          aria-label={`${brand.name} Boutique home`}
          className="shrink-0 rounded-sm transition-opacity hover:opacity-80"
        >
          <Image
            src="/images/priya-boutique-logo.png"
            alt="Priya Boutique"
            width={760}
            height={450}
            priority
            className="h-auto w-32 sm:w-36"
          />
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-3 text-sm font-medium xl:flex 2xl:gap-5"
        >
          <ProductsNavMenu />
          {primaryNavigation.map((item) => (
            <NavigationLink
              key={item.href}
              {...item}
              className="whitespace-nowrap"
            />
          ))}
        </nav>

        <HeaderUtilityActions />
      </div>
    </header>
  );
}
