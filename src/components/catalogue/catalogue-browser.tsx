import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { redirect } from "next/navigation";
import { getActiveCategories, getCatalogueProducts } from "@/lib/catalogue";
import {
  buildCatalogueHref,
  parseCatalogueFilters,
  type CatalogueSearchParams,
} from "@/lib/catalogue-filters";
import { ProductCard } from "./product-card";
import { CataloguePriceRange } from "./catalogue-price-range";
import { CatalogueSortSelect } from "./catalogue-sort-select";
import { AutoSubmitFilterForm } from "./auto-submit-filter-form";

interface CatalogueBrowserProps {
  pathname: string;
  title: string;
  description?: string | null;
  searchParams: CatalogueSearchParams;
  categorySlug?: string;
  collectionSlug?: string;
  pinnedOnly?: boolean;
  showCategoryFilter?: boolean;
}

function GoldenCornerFlower({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 180 180"
      fill="none"
      className={className}
    >
      {/* Main lotus / botanical bloom */}
      <path
        d="M28 152C32 122 48 102 74 94C58 118 46 138 28 152Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path
        d="M24 156C18 126 24 98 44 76C48 106 40 132 24 156Z"
        fill="currentColor"
        fillOpacity="0.12"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path
        d="M24 156C54 158 82 148 102 126C74 128 48 138 24 156Z"
        fill="currentColor"
        fillOpacity="0.12"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      {/* Delicate outer petals & leaves */}
      <path
        d="M16 122C12 102 18 82 30 66"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />
      <path
        d="M58 164C82 166 106 158 128 142"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />
      {/* Small secondary blossom */}
      <path
        d="M84 134C94 124 108 122 118 128C108 138 96 140 84 134Z"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1"
      />
      <path
        d="M42 62C46 48 56 38 68 34C66 48 56 58 42 62Z"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1"
      />
      {/* Fine gold stem & accents */}
      <path
        d="M14 166C44 138 78 118 122 108"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
        strokeOpacity="0.55"
      />
      <circle cx="76" cy="92" r="2.2" fill="currentColor" fillOpacity="0.75" />
      <circle cx="122" cy="108" r="2" fill="currentColor" fillOpacity="0.65" />
      <circle cx="68" cy="34" r="1.8" fill="currentColor" fillOpacity="0.6" />
    </svg>
  );
}

export async function CatalogueBrowser({
  pathname,
  title,
  searchParams,
  categorySlug,
  collectionSlug,
  pinnedOnly,
  showCategoryFilter = true,
}: CatalogueBrowserProps) {
  const filters = parseCatalogueFilters(searchParams);
  const categories = showCategoryFilter ? await getActiveCategories() : [];
  const { products, total, pageSize, redirectPage } = await getCatalogueProducts({
    filters,
    categorySlug,
    collectionSlug,
    pinnedOnly,
  });

  if (redirectPage !== undefined) {
    redirect(buildCatalogueHref(pathname, filters, redirectPage));
  }

  const totalPages = Math.ceil(total / pageSize);
  const lastPage = Math.max(1, totalPages);

  if (filters.page > lastPage) {
    redirect(buildCatalogueHref(pathname, filters, lastPage));
  }

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <header className="mb-8 sm:mb-10">
        <div
          className="relative mx-auto max-w-7xl overflow-hidden rounded-2xl border border-brand-champagne/60 px-6 py-3 text-center shadow-[0_18px_44px_-20px_rgba(109,38,59,0.45)] sm:px-12 sm:py-8"
          style={{
            background:
              "linear-gradient(135deg, #581C2E 0%, #6D263B 42%, #8A4352 74%, #C5A572 100%)",
          }}
        >
          {/* Soft warm ivory-gold sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 65% 75% at 50% 45%, rgba(247, 243, 236, 0.14) 0%, rgba(197, 165, 114, 0.12) 45%, transparent 78%)",
            }}
          />

          {/* Delicate inner champagne border frame */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-2 rounded-xl border border-brand-champagne/55 sm:inset-3"
          />

          {/* Aesthetic golden flowers: bottom-left & top-right corners */}
          <GoldenCornerFlower className="pointer-events-none absolute -bottom-2 -left-2 size-24 text-[#E5C88E] opacity-90 sm:size-32" />
          <GoldenCornerFlower className="pointer-events-none absolute -top-2 -right-2 size-24 rotate-180 text-[#E5C88E] opacity-90 sm:size-32" />

          <div className="relative mx-auto max-w-2xl">
            <p className="hidden text-[11px] font-semibold uppercase tracking-[0.28em] text-[#F2DFB8] sm:block">
              PRIYA&apos;S BOUTIQUE · CURATED COLLECTION
            </p>
            <h1 className="mt-0.5 text-center font-heading text-lg font-medium uppercase tracking-[0.08em] text-[#E5C88E] sm:mt-2 sm:text-4xl">
              {title}
            </h1>
          </div>
        </div>

      </header>

      <div className="grid gap-6 lg:grid-cols-[250px_minmax(0,1fr)] lg:items-start lg:gap-8">
        <aside className="relative lg:sticky lg:top-6">
          <details open className="group">
            <summary className="cursor-pointer list-none border-b border-border pb-3 pr-14 font-heading text-lg font-semibold uppercase text-foreground">
              Filters
            </summary>
            <AutoSubmitFilterForm action={pathname} className="mt-4">
            <div className="grid gap-0 sm:grid-cols-2 lg:grid-cols-1">
              {categorySlug === "clothing" ? (
                <fieldset className="border-b border-border py-5">
                  <legend className="mb-4 flex w-full items-center justify-between text-sm font-semibold text-foreground">
                    Categories <span aria-hidden="true" className="text-muted-foreground">−</span>
                  </legend>
                  <div className="grid gap-3 pl-1 text-sm">
                    <label className="flex items-center gap-3 font-medium text-brand-burgundy">
                      <input type="radio" name="clothingType" value="" defaultChecked={!filters.clothingType} className="size-3.5 accent-brand-burgundy" />
                      All Categories
                    </label>
                    <label className="flex items-center gap-3 text-foreground">
                      <input type="radio" name="clothingType" value="saree" defaultChecked={filters.clothingType === "saree"} className="size-3.5 accent-brand-burgundy" />
                      Saree
                    </label>
                    <label className="flex items-center gap-3 text-foreground">
                      <input type="radio" name="clothingType" value="lehenga" defaultChecked={filters.clothingType === "lehenga"} className="size-3.5 accent-brand-burgundy" />
                      Lehenga
                    </label>
                    <label className="flex items-center gap-3 text-foreground">
                      <input type="radio" name="clothingType" value="kurta" defaultChecked={filters.clothingType === "kurta"} className="size-3.5 accent-brand-burgundy" />
                      Kurta
                    </label>
                  </div>
                </fieldset>
              ) : null}
              {showCategoryFilter ? (
                <fieldset className="border-b border-border py-5">
                  <legend className="mb-4 flex w-full items-center justify-between text-sm font-semibold text-foreground">
                    Categories <span aria-hidden="true" className="text-muted-foreground">−</span>
                  </legend>
                  <div className="grid gap-3 pl-1 text-sm">
                    <label className="flex items-center gap-3">
                      <input type="radio" name="category" value="" defaultChecked={!filters.category} className="size-3.5 accent-brand-burgundy" />
                      All Categories
                    </label>
                    {categories.map((category) => (
                      <label key={category.id} className="flex items-center gap-3">
                        <input type="radio" name="category" value={category.slug} defaultChecked={filters.category === category.slug} className="size-3.5 accent-brand-burgundy" />
                        {category.name}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : null}
              <fieldset className="border-b border-border py-5">
                <legend className="flex w-full items-center justify-between text-sm font-semibold text-foreground">
                  Price Range <span aria-hidden="true" className="text-muted-foreground">−</span>
                </legend>
                <CataloguePriceRange minPrice={filters.minPrice} maxPrice={filters.maxPrice} />
              </fieldset>
              {categorySlug === "clothing" ? (
                <fieldset className="border-b border-border py-5">
                  <legend className="mb-4 flex w-full items-center justify-between text-sm font-semibold text-foreground">
                    Size <span aria-hidden="true" className="text-muted-foreground">−</span>
                  </legend>
                  <div className="grid grid-cols-4 gap-2">
                    {["XS", "S", "M", "L", "XL", "XXL", "Free Size"].map((size) => (
                      <label key={size}>
                        <input type="radio" name="size" value={size} defaultChecked={filters.size === size} className="peer sr-only" />
                        <span className="flex min-h-9 cursor-pointer items-center justify-center rounded border border-border px-2 text-xs font-medium peer-checked:border-brand-burgundy peer-checked:bg-brand-burgundy peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-brand-burgundy hover:border-brand-burgundy">
                          {size}
                        </span>
                      </label>
                    ))}
                  </div>
                  <input type="radio" name="size" value="" defaultChecked={!filters.size} className="sr-only" />
                </fieldset>
              ) : null}
              {categorySlug === "clothing" ? (
                <fieldset className="grid gap-3 border-b border-border py-5 text-sm">
                  <legend className="flex w-full items-center justify-between text-sm font-semibold text-foreground">
                    Collections <span aria-hidden="true" className="text-muted-foreground">−</span>
                  </legend>
                  <label className="flex items-center gap-3">
                    <input type="checkbox" name="newArrivals" value="1" defaultChecked={filters.newArrivals} className="size-4 accent-brand-burgundy" />
                    New Arrivals
                  </label>
                </fieldset>
              ) : null}
            </div>
            </AutoSubmitFilterForm>
          </details>
          <Link
            href={pathname}
            className="absolute right-0 top-0.5 text-sm font-medium text-brand-burgundy underline underline-offset-4"
          >
            Clear
          </Link>
        </aside>

        <section className="min-w-0">

      <div
        aria-live="polite"
        className="mb-7 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground"
      >
        <p>
          Showing {total} {total === 1 ? "result" : "results"} in total
          {filters.inStock ? <span className="ml-2 text-brand-burgundy">In stock</span> : null}
        </p>
        <CatalogueSortSelect pathname={pathname} filters={filters} />
      </div>

      {products.length > 0 ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-3 2xl:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-brand-champagne bg-white/70 px-6 py-14 text-center">
          <h2 className="font-heading text-2xl font-medium">
            No products available
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-muted-foreground">
            No products match the selected filters.
          </p>
          <Link
            href={pathname}
            className="mt-4 inline-block text-xs font-medium text-brand-burgundy underline underline-offset-4"
          >
            Clear filters
          </Link>
        </div>
      )}

      {totalPages > 1 ? (
        <nav
          aria-label="Catalogue pages"
          className="mt-10 flex items-center justify-center gap-5"
        >
          {filters.page > 1 ? (
            <Link
              rel="prev"
              href={buildCatalogueHref(pathname, filters, filters.page - 1)}
              className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-white px-4 text-sm font-medium hover:border-brand-burgundy"
            >
              <ArrowLeft aria-hidden="true" className="size-4" />
              Previous
            </Link>
          ) : null}
          <span className="text-sm text-muted-foreground">
            Page {filters.page} of {totalPages}
          </span>
          {filters.page < totalPages ? (
            <Link
              rel="next"
              href={buildCatalogueHref(pathname, filters, filters.page + 1)}
              className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-white px-4 text-sm font-medium hover:border-brand-burgundy"
            >
              Next
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          ) : null}
        </nav>
      ) : null}
        </section>
      </div>
    </main>
  );
}
