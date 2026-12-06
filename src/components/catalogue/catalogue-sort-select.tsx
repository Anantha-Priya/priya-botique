"use client";

import type { CatalogueFilters } from "@/lib/catalogue-filters";

interface CatalogueSortSelectProps {
  pathname: string;
  filters: CatalogueFilters;
}

export function CatalogueSortSelect({ pathname, filters }: CatalogueSortSelectProps) {
  return (
    <form action={pathname} method="get" className="flex items-center gap-2">
      {filters.category ? <input type="hidden" name="category" value={filters.category} /> : null}
      {filters.clothingType ? <input type="hidden" name="clothingType" value={filters.clothingType} /> : null}
      {filters.minPrice !== undefined ? <input type="hidden" name="minPrice" value={filters.minPrice} /> : null}
      {filters.maxPrice !== undefined ? <input type="hidden" name="maxPrice" value={filters.maxPrice} /> : null}
      {filters.size ? <input type="hidden" name="size" value={filters.size} /> : null}
      {filters.sizes.map((size) => (
        <input key={size} type="hidden" name="sizes" value={size} />
      ))}
      {filters.color ? <input type="hidden" name="color" value={filters.color} /> : null}
      {filters.attribute && filters.attributeValue ? (
        <>
          <input type="hidden" name="attribute" value={filters.attribute} />
          <input type="hidden" name="attributeValue" value={filters.attributeValue} />
        </>
      ) : null}
      {filters.inStock ? <input type="hidden" name="inStock" value="1" /> : null}
      {filters.newArrivals ? <input type="hidden" name="newArrivals" value="1" /> : null}
      {Object.entries(filters.dynamic).flatMap(([id, selected]) => [
        ...selected.values.map((value) => <input key={`${id}-${value}`} type="hidden" name={`filter.${id}`} value={value} />),
        ...(selected.minPrice !== undefined ? [<input key={`${id}-min`} type="hidden" name={`filter.${id}.min`} value={selected.minPrice} />] : []),
        ...(selected.maxPrice !== undefined ? [<input key={`${id}-max`} type="hidden" name={`filter.${id}.max`} value={selected.maxPrice} />] : []),
      ])}
      <label htmlFor="catalogue-sort" className="whitespace-nowrap text-sm text-muted-foreground">
        Sort by:
      </label>
      <select
        id="catalogue-sort"
        name="sort"
        defaultValue={filters.sort}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
        className="h-10 rounded-md border border-border bg-white px-3 text-sm text-foreground"
      >
        <option value="newest">Newest</option>
        <option value="price-asc">Price: low to high</option>
        <option value="price-desc">Price: high to low</option>
      </select>
    </form>
  );
}
