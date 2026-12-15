import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col items-center justify-center px-4 py-20 text-center sm:px-6 lg:px-8">
      <p className="text-sm font-semibold uppercase tracking-[0.22em] text-brand-burgundy">
        404 · Page not found
      </p>
      <h1 className="mt-4 font-heading text-4xl font-medium text-foreground sm:text-5xl">
        We couldn&apos;t find that page
      </h1>
      <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">
        The page may have moved or the address may be incorrect.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex min-h-11 items-center justify-center rounded-md bg-brand-burgundy px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-burgundy/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Return to PRIYA&apos;S BOUTIQUE
      </Link>
    </main>
  );
}
