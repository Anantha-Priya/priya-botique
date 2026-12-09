import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, Clock3, ShoppingBag } from "lucide-react";
import { requireCustomer } from "@/lib/auth/require-customer";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Checkout information for your PRIYA Boutique order.",
};

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
          <p role="status" className="text-sm text-muted-foreground">
            Loading checkout...
          </p>
        </main>
      }
    >
      <CheckoutPlaceholder />
    </Suspense>
  );
}

async function CheckoutPlaceholder() {
  await requireCustomer("/checkout");

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 items-center px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <section
        aria-labelledby="checkout-heading"
        className="w-full rounded-2xl border border-brand-champagne/45 bg-card p-6 text-center shadow-(--shadow-card) sm:p-10"
      >
        <div className="mx-auto grid size-14 place-items-center rounded-full bg-brand-beige/65 text-brand-burgundy">
          <Clock3 aria-hidden="true" className="size-7" />
        </div>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-brand-burgundy">
          PRIYA Boutique
        </p>
        <h1
          id="checkout-heading"
          className="mt-2 font-heading text-3xl font-medium text-foreground sm:text-4xl"
        >
          Checkout is being prepared
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
          Online payment is not available yet. No payment has been taken, and
          your items are still in your shopping bag.
        </p>
        <Link
          href="/cart"
          className="mx-auto mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-brand-burgundy px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-burgundy/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          <ShoppingBag aria-hidden="true" className="size-4" />
          Return to your cart
        </Link>
      </section>
    </main>
  );
}
