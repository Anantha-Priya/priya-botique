import type { CatalogueFilterConfiguration } from "@/lib/catalogue-filter-config";

export type CatalogueSort = "newest" | "price-asc" | "price-desc";
export type ClothingType = "saree" | "lehenga" | "kurta";
export type NewArrivalCategory =
  | "saree"
  | "kurta"
  | "lehenga"
  | "jewellery"
  | "accessories";

export function normalizeCatalogueColorLabel(color: string): string {
  const normalized = color.trim();
  return normalized.toLowerCase() === "sliver" ? "Silver" : normalized;
}

export function getCatalogueColorFilterValues(color: string): string[] {
  if (normalizeCatalogueColorLabel(color).toLowerCase() === "silver") {
    return ["Silver", "silver", "Sliver", "sliver"];
  }
  return [color];
}

export interface CatalogueFilters {
  category: string;
  clothingType: ClothingType | "";
  arrivalCategory: NewArrivalCategory | "";
  minPrice?: number;
  maxPrice?: number;
  priceRange: string;
  size: string;
  sizes: string[];
  color: string;
  attribute: string;
  attributeValue: string;
  inStock: boolean;
  newArrivals: boolean;
  sort: CatalogueSort;
  page: number;
  dynamic: Record<string, { values: string[]; minPrice?: number; maxPrice?: number }>;
}

export type CatalogueSearchParams = Record<
  string,
  string | string[] | undefined
>;

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const allowedSorts = new Set<CatalogueSort>([
  "newest",
  "price-asc",
  "price-desc",
]);
const allowedAttributes = new Set([
  "material",
  "dimensions",
]);
const allowedClothingTypes = new Set<ClothingType>([
  "saree",
  "lehenga",
  "kurta",
]);
const allowedNewArrivalCategories = new Set<NewArrivalCategory>([
  "saree",
  "kurta",
  "lehenga",
  "jewellery",
  "accessories",
]);

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function cleanText(value: string | undefined, maxLength: number): string {
  return value?.trim().slice(0, maxLength) ?? "";
}

const priceRanges: Record<string, { min?: number; max?: number }> = {
  "0-10000": { min: 0, max: 10000 },
  "0-5000": { min: 0, max: 5000 },
  "5000-10000": { min: 5000, max: 10000 },
  "10000-15000": { min: 10000, max: 15000 },
  "15000-25000": { min: 15000, max: 25000 },
  "25000-": { min: 25000 },
};
function parsePrice(value: string | undefined): number | undefined {
  if (!value || !/^\d+(?:\.\d{1,2})?$/.test(value)) {
    return undefined;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function parseCatalogueFilters(
  params: CatalogueSearchParams,
  configuration?: CatalogueFilterConfiguration | null,
): CatalogueFilters {
  const sortValue = firstValue(params.sort);
  const pageValue = firstValue(params.page);
  const clothingTypeValue = firstValue(params.clothingType);
  const arrivalCategoryValue = firstValue(params.arrivalCategory);
  const parsedPage = pageValue && /^\d+$/.test(pageValue)
    ? Number(pageValue)
    : 1;

  const priceRangeValue = firstValue(params.priceRange);
  const priceRange =
    priceRangeValue && Object.prototype.hasOwnProperty.call(priceRanges, priceRangeValue)
      ? priceRangeValue
      : "";

  const range = priceRange ? priceRanges[priceRange] : undefined;
  const dynamic: CatalogueFilters["dynamic"] = {};
  const sizes = [...new Set(
    (Array.isArray(params.sizes) ? params.sizes : [params.sizes])
      .filter((value): value is string => typeof value === "string")
      .map((value) => cleanText(value, 40))
      .filter(Boolean),
  )].slice(0, 40);
  for (const filter of configuration?.filters ?? []) {
    if (!filter.enabled) continue;
    const key = `filter.${filter.id}`;
    if (filter.type === "price-range") {
      const minimum = parsePrice(firstValue(params[`${key}.min`]) ?? firstValue(params.minPrice));
      const maximum = parsePrice(firstValue(params[`${key}.max`]) ?? firstValue(params.maxPrice));
      if (minimum !== undefined || maximum !== undefined) dynamic[filter.id] = { values: [], minPrice: minimum, maxPrice: maximum };
      continue;
    }
    const selected = (Array.isArray(params[key]) ? params[key] : [params[key]])
      .filter((value): value is string => typeof value === "string")
      .map((value) => cleanText(value, 100));
    const validValues = new Set(filter.options.filter((option) => option.enabled).map((option) => option.value));
    const values = [...new Set(selected.filter((value) => validValues.has(value)))];
    if (values.length) dynamic[filter.id] = { values };
  }

  return {
    category: cleanText(firstValue(params.category), 80).match(slugPattern)
      ? cleanText(firstValue(params.category), 80)
      : "",
    clothingType: allowedClothingTypes.has(clothingTypeValue as ClothingType)
      ? (clothingTypeValue as ClothingType)
      : "",
    arrivalCategory: allowedNewArrivalCategories.has(arrivalCategoryValue as NewArrivalCategory)
      ? (arrivalCategoryValue as NewArrivalCategory)
      : "",
    minPrice: range ? range.min : parsePrice(firstValue(params.minPrice)),
    maxPrice: range ? range.max : parsePrice(firstValue(params.maxPrice)),
    priceRange,
    size: cleanText(firstValue(params.size), 40),
    sizes,
    color: cleanText(firstValue(params.color), 40),
    attribute: allowedAttributes.has(firstValue(params.attribute) ?? "")
      ? firstValue(params.attribute) ?? ""
      : "",
    attributeValue: cleanText(firstValue(params.attributeValue), 60),
    inStock: firstValue(params.inStock) === "1",
    newArrivals: firstValue(params.newArrivals) === "1",
    sort:
      sortValue && allowedSorts.has(sortValue as CatalogueSort)
        ? (sortValue as CatalogueSort)
        : "newest",
    page:
      Number.isSafeInteger(parsedPage) && parsedPage > 0
        ? Math.min(parsedPage, 1_000_000)
        : 1,
    dynamic,
  };
}

export function buildCatalogueHref(
  pathname: string,
  filters: CatalogueFilters,
  page: number,
): string {
  const params = new URLSearchParams();

  if (filters.category) params.set("category", filters.category);
  if (filters.clothingType) params.set("clothingType", filters.clothingType);
  if (filters.arrivalCategory) params.set("arrivalCategory", filters.arrivalCategory);
  if (filters.priceRange) params.set("priceRange", filters.priceRange);
  else {
    if (filters.minPrice !== undefined) params.set("minPrice", String(filters.minPrice));
    if (filters.maxPrice !== undefined) params.set("maxPrice", String(filters.maxPrice));
  }
  if (filters.size) params.set("size", filters.size);
  for (const size of filters.sizes) params.append("sizes", size);
  if (filters.color) params.set("color", filters.color);
  if (filters.attribute && filters.attributeValue) {
    params.set("attribute", filters.attribute);
    params.set("attributeValue", filters.attributeValue);
  }
  if (filters.inStock) params.set("inStock", "1");
  if (filters.newArrivals) params.set("newArrivals", "1");
  for (const [id, selected] of Object.entries(filters.dynamic)) {
    for (const value of selected.values) params.append(`filter.${id}`, value);
    if (selected.minPrice !== undefined) params.set(`filter.${id}.min`, String(selected.minPrice));
    if (selected.maxPrice !== undefined) params.set(`filter.${id}.max`, String(selected.maxPrice));
  }
  if (filters.sort !== "newest") params.set("sort", filters.sort);
  if (page > 1) params.set("page", String(page));

  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}
