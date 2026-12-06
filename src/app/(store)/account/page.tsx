import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  ChevronDown,
  ChevronRight,
  Heart,
  LogOut,
  MapPin,
  PackageCheck,
  ShoppingCart,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { AddressManager } from "@/components/account/address-manager";
import { ProfileForm } from "@/components/account/profile-form";
import { createRenderClient } from "@/lib/supabase/render-server";

export const metadata: Metadata = { title: "My account" };

type AccountPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

type AccountSection = "profile" | "addresses";

type AccountNavigationItem = {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
  section?: AccountSection;
};

function AccountNavigationList({
  items,
  activeSection,
}: {
  items: AccountNavigationItem[];
  activeSection: AccountSection;
}) {
  return (
    <ul className="divide-y divide-border lg:flex lg:flex-1 lg:flex-col">
      {items.map(({ href, label, description, icon: Icon, section }) => {
        const isActive = section === activeSection;
        return (
          <li key={label} className="lg:flex-1">
            <Link
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={`group flex min-h-[4.75rem] items-center gap-3 px-4 py-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-burgundy lg:h-full ${
                isActive ? "bg-brand-beige/45" : "hover:bg-brand-beige/25"
              }`}
            >
              <span
                className={`grid size-10 shrink-0 place-items-center rounded-xl transition-colors ${
                  isActive
                    ? "bg-brand-burgundy text-white"
                    : "bg-brand-beige/55 text-brand-burgundy group-hover:bg-brand-beige"
                }`}
              >
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-heading text-base font-semibold leading-5 text-foreground">
                  {label}
                </span>
                <span className="mt-1 block text-xs leading-4 text-muted-foreground">
                  {description}
                </span>
              </span>
              {!section || !isActive ? (
                <ChevronRight
                  className="size-4 shrink-0 text-brand-burgundy/55 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function AccountPage({ searchParams }: AccountPageProps) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          <p role="status" className="text-sm text-muted-foreground">
            Loading your account...
          </p>
        </main>
      }
    >
      <AccountContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AccountContent({ searchParams }: AccountPageProps) {
  const supabase = await createRenderClient();
  const [{ data: userData }, params] = await Promise.all([
    supabase.auth.getUser(),
    searchParams,
  ]);
  const user = userData.user;

  if (!user) {
    redirect("/login?next=%2Faccount");
  }

  const [
    { data: profile },
    { data: addresses, error: addressError },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name,phone,role")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("addresses")
      .select("id,user_id,full_name,phone,line1,line2,city,state,postal_code,country,is_default")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  const section = Array.isArray(params.section)
    ? params.section[0]
    : params.section;
  const activeSection: AccountSection =
    section === "addresses" ? "addresses" : "profile";
  const migrationPending =
    addressError?.code === "PGRST205" ||
    addressError?.code === "42P01";
  const displayName = profile?.full_name?.trim();
  const isAdmin = profile?.role === "admin";

  const accountNavigation: AccountNavigationItem[] = [
    {
      href: "/account?section=profile",
      label: "Personal Information",
      description: "Name, email and mobile",
      icon: UserRound,
      section: "profile",
    },
    {
      href: "/account?section=addresses",
      label: "Saved Addresses",
      description: `${addresses?.length ?? 0} delivery addresses saved`,
      icon: MapPin,
      section: "addresses",
    },
    {
      href: "/wishlist",
      label: "My Wishlist",
      description: "View your saved styles",
      icon: Heart,
    },
    {
      href: "/cart",
      label: "Shopping Cart",
      description: "Review items in your bag",
      icon: ShoppingCart,
    },
    {
      href: "/contact",
      label: "My Orders & Tracking",
      description: "Get order assistance from our team",
      icon: PackageCheck,
    },
  ];
  const selectedNavigationItem = accountNavigation.find(
    (item) => item.section === activeSection,
  );
  const SelectedIcon = selectedNavigationItem?.icon ?? UserRound;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
      <div className="mx-auto max-w-5xl">
        <header className="mb-6 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-burgundy">
              My account
            </p>
            <h1 className="mt-1 break-words font-heading text-2xl font-medium text-foreground sm:text-4xl">
              {displayName ? `Welcome, ${displayName.split(/\s+/)[0]}` : "Welcome"}
            </h1>
          </div>
          <form action="/auth/logout" method="post" className="shrink-0">
            <button
              type="submit"
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-brand-burgundy/20 bg-card px-3 text-xs font-semibold text-brand-burgundy transition-colors hover:border-brand-burgundy/40 hover:bg-brand-beige/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-burgundy sm:px-3.5 sm:text-sm"
            >
              <LogOut className="size-4" aria-hidden="true" />
              Sign out
            </button>
          </form>
        </header>

        <div className="grid items-start gap-5 lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-stretch lg:gap-6">
          {isAdmin ? (
            <div className="hidden justify-end lg:col-start-2 lg:row-start-1 lg:flex">
              <Link
                href="/admin/dashboard"
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-brand-champagne/65 bg-card px-3.5 text-sm font-semibold text-brand-burgundy transition-colors hover:bg-brand-beige/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-burgundy"
              >
                Admin Dashboard
                <ChevronRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          ) : null}
          <aside className={`min-w-0 lg:col-start-1 ${isAdmin ? "lg:row-start-2" : "lg:row-start-1"} lg:h-full`}>
            <details className="group overflow-hidden rounded-2xl border border-brand-champagne/45 bg-card shadow-(--shadow-card) lg:hidden">
              <summary className="flex min-h-[4.75rem] cursor-pointer list-none items-center gap-3 px-4 py-3 transition-colors hover:bg-brand-beige/25 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-burgundy [&::-webkit-details-marker]:hidden">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-burgundy text-white">
                  <SelectedIcon className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-heading text-base font-semibold leading-5 text-foreground">
                    Account Menu
                  </span>
                  <span className="mt-1 block text-xs leading-4 text-muted-foreground">
                    {selectedNavigationItem?.label ?? "Personal Information"}
                  </span>
                </span>
                <ChevronDown
                  className="size-4 shrink-0 text-brand-burgundy transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <nav
                aria-label="Account sections"
                className="border-t border-border"
              >
                <AccountNavigationList
                  items={accountNavigation}
                  activeSection={activeSection}
                />
              </nav>
            </details>

            <nav
              aria-label="Account sections"
              className="hidden overflow-hidden rounded-2xl border border-brand-champagne/45 bg-card shadow-(--shadow-card) lg:flex lg:h-full lg:flex-col"
            >
              <AccountNavigationList
                items={accountNavigation}
                activeSection={activeSection}
              />
            </nav>
          </aside>

          <section
            aria-label="Account details"
            className={`min-w-0 lg:col-start-2 ${isAdmin ? "lg:row-start-2" : "lg:row-start-1"} lg:h-full`}
          >
            {activeSection === "addresses" ? (
              <AddressManager
                initialAddresses={addresses ?? []}
                migrationPending={migrationPending}
              />
            ) : (
              <ProfileForm
                fullName={profile?.full_name ?? ""}
                phone={profile?.phone ?? ""}
                email={user.email ?? ""}
                addresses={addresses ?? []}
                addressStoragePending={migrationPending}
              />
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
