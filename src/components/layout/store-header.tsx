import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { HeaderUtilityActions } from "@/components/layout/header-utility-actions";
import { SmartStickyHeader } from "@/components/layout/smart-sticky-header";
import { NavigationLink } from "@/components/layout/navigation-link";
import { ProductsNavMenu } from "@/components/layout/products-nav-menu";
import { primaryNavigation } from "@/data/navigation";
import { brand } from "@/lib/brand";
import { createRenderClient } from "@/lib/supabase/render-server";

export function StoreHeader() {
  return (
    <SmartStickyHeader>
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-0.5 sm:gap-3 sm:px-6 lg:px-8">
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
              className="h-auto w-28 sm:w-32"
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

          <Suspense fallback={<HeaderUtilityActions isAdmin={false} />}>
            <AdminAwareHeaderUtilityActions />
          </Suspense>
        </div>
      </header>
    </SmartStickyHeader>
  );
}

async function AdminAwareHeaderUtilityActions() {
  const supabase = await createRenderClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError && userError.name !== "AuthSessionMissingError") {
    console.error("Unable to verify the current user for storefront navigation.", userError);
  }

  let isAdmin = false;
  if (userData.user) {
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userData.user.id)
      .maybeSingle();

    if (profileError) {
      console.error("Unable to load the current user's role for storefront navigation.", profileError);
    }
    isAdmin = profile?.role === "admin";
  }

  return <HeaderUtilityActions isAdmin={isAdmin} />;
}
