import Link from "next/link";
import { ArrowLeft, ArrowRight, ChevronDown } from "lucide-react";
import { redirect } from "next/navigation";
import {
  getActiveCategories,
  getActiveCatalogueFacetValues,
  getActiveCatalogueFilterConfiguration,
  getCatalogueProducts,
} from "@/lib/catalogue";
import {
  buildCatalogueHref,
  parseCatalogueFilters,
  type CatalogueSearchParams,
} from "@/lib/catalogue-filters";
import { ProductCard } from "./product-card";
import { CatalogueSortSelect } from "./catalogue-sort-select";
import { AutoSubmitFilterForm } from "./auto-submit-filter-form";
import { CataloguePriceRange } from "./catalogue-price-range";
import { ResponsiveFilterDetails } from "./responsive-filter-details";
import { getVisibleCatalogueFilters } from "@/lib/catalogue-filter-config";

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

function getColorSwatch(color: string): string {
  const name = color.trim().toLowerCase();
  if (/rose gold/.test(name)) return "#B76E79";
  if (/champagne/.test(name)) return "#F7E7CE";
  if (/burgundy|maroon|wine/.test(name)) return "#6D263B";
  if (/red|crimson|scarlet/.test(name)) return "#B42332";
  if (/pink|rose/.test(name)) return "#D96C9D";
  if (/orange|rust|copper/.test(name)) return "#C76B32";
  if (/yellow|mustard/.test(name)) return "#D5A900";
  if (/gold/.test(name)) return "#C5A572";
  if (/green|olive/.test(name)) return "#39744A";
  if (/teal|turquoise/.test(name)) return "#268A8A";
  if (/blue|navy/.test(name)) return "#416A9C";
  if (/purple|violet|lavender/.test(name)) return "#80549A";
  if (/brown|coffee/.test(name)) return "#795548";
  if (/silver|grey|gray/.test(name)) return "#9A9A9A";
  if (/white|ivory|cream/.test(name)) return "#F7F3EC";
  if (/black/.test(name)) return "#292522";
  return "#6D263B";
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
  const [configuration, categories, catalogueFacets] = await Promise.all([
    categorySlug ? getActiveCatalogueFilterConfiguration(categorySlug) : Promise.resolve(null),
    showCategoryFilter ? getActiveCategories() : Promise.resolve([]),
    categorySlug === "clothing" || categorySlug === "accessories"
      ? getActiveCatalogueFacetValues(categorySlug)
      : pinnedOnly
        ? getActiveCatalogueFacetValues(undefined, true)
      : Promise.resolve({ sizes: [], colors: [] }),
  ]);
  const storefrontConfiguration = configuration?.category_slug === "accessories"
    ? {
        ...configuration,
        filters: configuration.filters.map((filter) =>
          filter.source === "variant.color"
            ? {
                ...filter,
                options: catalogueFacets.colors.map((color, order) => ({
                  value: color,
                  label: color,
                  enabled: true,
                  order,
                })),
              }
            : filter,
        ),
      }
    : configuration;
  const filters = parseCatalogueFilters(searchParams, storefrontConfiguration);
  const { products, total, pageSize, redirectPage } = await getCatalogueProducts({
    filters,
    configuration: storefrontConfiguration,
    categorySlug,
    collectionSlug,
    pinnedOnly,
  });

  if (redirectPage !== undefined) {
    redirect(buildCatalogueHref(pathname, filters, redirectPage));
  }

  const totalPages = Math.ceil(total / pageSize);
  const lastPage = Math.max(1, totalPages);
  const visibleFilters = getVisibleCatalogueFilters(storefrontConfiguration);
  const priceFilter = visibleFilters.find(
    (filter) => filter.source === "product.base_price",
  );
  const clothingFilters = categorySlug === "clothing";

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
          <ResponsiveFilterDetails className="group">
            <summary className="flex cursor-pointer list-none items-center justify-start gap-2 border-b border-border pb-3 pr-16 font-heading text-lg font-semibold uppercase text-foreground [&::-webkit-details-marker]:hidden lg:hidden">
              <span>Filters</span>
              <ChevronDown
                aria-hidden="true"
                className="size-4 text-brand-burgundy transition-transform group-open:rotate-180"
              />
            </summary>
            <div className="hidden border-b border-border pb-3 pr-16 font-heading text-lg font-semibold uppercase text-foreground lg:block">
              Filters
            </div>
            <AutoSubmitFilterForm action={pathname} className="mt-4 lg:block">
            <div className="grid gap-0 sm:grid-cols-2 lg:grid-cols-1">
              {pinnedOnly ? (
                <fieldset className="border-b border-border py-5">
                  <legend className="mb-4 flex w-full items-center justify-between text-sm font-semibold text-foreground">
                    Category <span aria-hidden="true" className="text-muted-foreground">−</span>
                  </legend>
                  <div className="grid gap-3 pl-1 text-sm">
                    {[
                      { value: "", label: "All New Arrivals" },
                      { value: "saree", label: "Saree" },
                      { value: "kurta", label: "Kurta" },
                      { value: "lehenga", label: "Lehenga" },
                      { value: "jewellery", label: "Jewels" },
                      { value: "accessories", label: "Accessories" },
                    ].map((category) => (
                      <label key={category.value || "all"} className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="arrivalCategory"
                          value={category.value}
                          defaultChecked={filters.arrivalCategory === category.value}
                          className="size-3.5 accent-brand-burgundy"
                        />
                        {category.label}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : showCategoryFilter ? (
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
              {clothingFilters ? (
                <fieldset className="border-b border-border py-5">
                  <legend className="mb-4 text-sm font-semibold text-foreground">
                    Clothing Type
                  </legend>
                  <div className="grid gap-3 pl-1 text-sm">
                    {[
                      { value: "", label: "All Clothing" },
                      { value: "saree", label: "Saree" },
                      { value: "kurta", label: "Kurta" },
                      { value: "lehenga", label: "Lehenga" },
                    ].map((type) => (
                      <label key={type.value} className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="clothingType"
                          value={type.value}
                          defaultChecked={filters.clothingType === type.value}
                          className="size-4 accent-brand-burgundy"
                        />
                        {type.label}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : null}
              {pinnedOnly || clothingFilters ? (
                <fieldset className="border-b border-border py-5">
                  <legend className="mb-3 text-sm font-semibold text-foreground">
                    Price Range
                  </legend>
                  <CataloguePriceRange
                    minPrice={priceFilter ? filters.dynamic[priceFilter.id]?.minPrice : filters.minPrice}
                    maxPrice={priceFilter ? filters.dynamic[priceFilter.id]?.maxPrice : filters.maxPrice}
                    minBound={0}
                    maxBound={100000}
                    step={500}
                    parameterPrefix={priceFilter ? `filter.${priceFilter.id}` : ""}
                  />
                </fieldset>
              ) : null}
              {clothingFilters ? (
                <fieldset className="border-b border-border py-5">
                  <legend className="mb-4 text-sm font-semibold text-foreground">
                    Color
                  </legend>
                  {catalogueFacets.colors.length ? (
                    <div className="grid grid-cols-4 gap-x-1 gap-y-3">
                      {catalogueFacets.colors.map((color) => (
                        <label
                          key={color}
                          className="group/color flex min-w-0 cursor-pointer flex-col items-center gap-1.5"
                          title={color}
                        >
                          <input
                            type="radio"
                            name="color"
                            value={color}
                            defaultChecked={filters.color === color}
                            aria-label={color}
                            className="peer sr-only"
                          />
                          <span
                            aria-hidden="true"
                            className="grid size-8 place-items-center rounded-full border border-brand-charcoal/15 ring-brand-burgundy transition group-hover/color:ring-2 peer-checked:ring-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-burgundy"
                            style={{ backgroundColor: getColorSwatch(color) }}
                          >
                            {filters.color === color ? (
                              <span className="size-2 rounded-full bg-white shadow-sm" />
                            ) : null}
                          </span>
                          <span className="w-full max-w-14 truncate text-center text-[10px] text-muted-foreground">
                            {color}
                          </span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Colors will appear here as they are added to active product variants.
                    </p>
                  )}
                  {filters.color ? (
                    <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-xs text-brand-burgundy">
                      <input
                        type="radio"
                        name="color"
                        value=""
                        defaultChecked={!filters.color}
                        className="size-3.5 accent-brand-burgundy"
                      />
                      Clear color
                    </label>
                  ) : null}
                </fieldset>
              ) : null}
              {clothingFilters ? (
                <details className="group border-b border-border py-5" open={filters.sizes.length > 0}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">
                    <span>
                      Size
                      {filters.sizes.length ? (
                        <span className="ml-2 text-xs font-normal text-brand-burgundy">
                          {filters.sizes.length} selected
                        </span>
                      ) : null}
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-lg leading-none text-brand-burgundy transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {catalogueFacets.sizes.map((size) => (
                      <label key={size} className="cursor-pointer">
                        <input
                          type="checkbox"
                          name="sizes"
                          value={size}
                          defaultChecked={filters.sizes.includes(size)}
                          className="peer sr-only"
                        />
                        <span className="inline-flex min-h-9 min-w-10 items-center justify-center rounded-md border border-brand-champagne/45 bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:border-brand-burgundy/50 peer-checked:border-brand-burgundy peer-checked:bg-brand-burgundy peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-burgundy">
                          {size}
                        </span>
                      </label>
                    ))}
                    {!catalogueFacets.sizes.length ? (
                      <p className="text-xs text-muted-foreground">
                        Sizes will appear here as they are added to clothing variants.
                      </p>
                    ) : null}
                  </div>
                </details>
              ) : null}
              {visibleFilters
                .filter(
                  (filter) =>
                    !(pinnedOnly && filter.source === "variant.color") &&
                    (!clothingFilters ||
                      (filter.source !== "product.base_price" &&
                        filter.source !== "variant.size" &&
                        filter.source !== "variant.color" &&
                        filter.source !== "product.attribute:product_type")),
                )
                .map((filter) => {
                const selected = filters.dynamic[filter.id];
                const options = filter.options.filter((option) => option.enabled).sort((a, b) => a.order - b.order);
                return (
                  <fieldset key={filter.id} className="border-b border-border py-5">
                    <legend className="mb-4 flex w-full items-center justify-between text-sm font-semibold text-foreground">{filter.label}<span aria-hidden="true" className="text-muted-foreground">−</span></legend>
                    {filter.type === "price-range" ? (
                      <CataloguePriceRange
                        minPrice={selected?.minPrice}
                        maxPrice={selected?.maxPrice}
                        minBound={filter.price?.min ?? 0}
                        maxBound={filter.price?.max ?? 100000}
                        step={filter.price?.step ?? 500}
                        parameterPrefix={`filter.${filter.id}`}
                      />
                    ) : filter.type === "dropdown" ? (
                      <select name={`filter.${filter.id}`} defaultValue={selected?.values[0] ?? ""} className="h-10 w-full rounded-md border border-border bg-white px-3 text-sm text-foreground"><option value="">All</option>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
                    ) : filter.type === "multi-select" ? (
                      <select name={`filter.${filter.id}`} multiple defaultValue={selected?.values ?? []} className="min-h-24 w-full rounded-md border border-border bg-white px-3 py-2 text-sm text-foreground">{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
                    ) : filter.source === "variant.color" ? (
                      <div className="grid grid-cols-4 gap-x-1 gap-y-3">
                        {options.map((option) => (
                          <label
                            key={option.value}
                            className="group/color flex min-w-0 cursor-pointer flex-col items-center gap-1.5"
                            title={option.label}
                          >
                            <input
                              type="checkbox"
                              name={`filter.${filter.id}`}
                              value={option.value}
                              defaultChecked={selected?.values.includes(option.value)}
                              aria-label={option.label}
                              className="peer sr-only"
                            />
                            <span
                              aria-hidden="true"
                              className="grid size-8 place-items-center rounded-full border border-brand-charcoal/15 ring-brand-burgundy transition group-hover/color:ring-2 peer-checked:ring-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-burgundy"
                              style={{ backgroundColor: getColorSwatch(option.value) }}
                            >
                              {selected?.values.includes(option.value) ? (
                                <span className="size-2 rounded-full bg-white shadow-sm" />
                              ) : null}
                            </span>
                            <span className="w-full max-w-14 truncate text-center text-[10px] text-muted-foreground">
                              {option.label}
                            </span>
                          </label>
                        ))}
                      </div>
                    ) : (
                      <div className="grid gap-3 pl-1 text-sm">{options.map((option) => <label key={option.value} className="flex items-center gap-3"><input type="checkbox" name={`filter.${filter.id}`} value={option.value} defaultChecked={selected?.values.includes(option.value)} className="size-4 accent-brand-burgundy" />{option.label}</label>)}</div>
                    )}
                  </fieldset>
                );
              })}
            </div>
            </AutoSubmitFilterForm>
          </ResponsiveFilterDetails>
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
