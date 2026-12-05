export type CatalogueFilterSource =
  | "variant.size"
  | "variant.color"
  | "product.fabric"
  | "product.base_price"
  | `product.attribute:${string}`
  | `variant.attribute:${string}`;

export type CatalogueFilterType = "checkbox" | "dropdown" | "multi-select" | "price-range";

export interface CatalogueFilterOption {
  value: string;
  label: string;
  enabled: boolean;
  order: number;
}

export interface CatalogueFilterDefinition {
  id: string;
  label: string;
  source: CatalogueFilterSource;
  type: CatalogueFilterType;
  enabled: boolean;
  order: number;
  options: CatalogueFilterOption[];
  price?: { min: number; max: number; step: number };
}

export interface CatalogueFilterConfiguration {
  category_slug: string;
  filters: CatalogueFilterDefinition[];
  is_active: boolean;
}

export interface CatalogueFilterProductRecord {
  fabric: string | null;
  attributes: Record<string, unknown>;
  base_price: string | number;
  product_variants: {
    size: string | null;
    color: string | null;
    attributes: Record<string, unknown>;
    is_active: boolean;
  }[];
}

function scalarValue(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return null;
}

export function catalogueOptionExistsInProducts(
  source: string,
  value: string,
  products: CatalogueFilterProductRecord[],
): boolean {
  return products.some((product) => {
    if (source === "product.fabric") return product.fabric === value;
    if (source.startsWith("product.attribute:")) return scalarValue(product.attributes[source.slice("product.attribute:".length)]) === value;
    if (source === "product.base_price") return String(product.base_price) === value;
    return product.product_variants.some((variant) => {
      if (!variant.is_active) return false;
      if (source === "variant.size") return variant.size === value;
      if (source === "variant.color") return variant.color === value;
      if (source.startsWith("variant.attribute:")) return scalarValue(variant.attributes[source.slice("variant.attribute:".length)]) === value;
      return false;
    });
  });
}

export function normalizeCatalogueFilterOrder(filters: CatalogueFilterDefinition[]): CatalogueFilterDefinition[] {
  return filters.map((filter, index) => ({
    ...filter,
    order: index,
    options: filter.options.map((option, optionIndex) => ({ ...option, order: optionIndex })),
  }));
}

export function getVisibleCatalogueFilters(configuration: CatalogueFilterConfiguration | null | undefined): CatalogueFilterDefinition[] {
  return normalizeCatalogueFilterOrder(configuration?.filters.filter((filter) =>
    filter.enabled && (filter.type === "price-range" || filter.options.some((option) => option.enabled)),
  ) ?? []);
}

const sourcePattern = /^(variant\.(?:size|color)|product\.(?:fabric|base_price)|(?:product|variant)\.attribute:[a-zA-Z0-9_-]{1,60})$/;
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const types = new Set<CatalogueFilterType>(["checkbox", "dropdown", "multi-select", "price-range"]);

export function parseFilterConfiguration(value: unknown, categorySlug: string): CatalogueFilterConfiguration | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  if (row.category_slug !== categorySlug || typeof row.is_active !== "boolean" || !Array.isArray(row.filters)) return null;

  const filters: CatalogueFilterDefinition[] = [];
  for (const item of row.filters) {
    if (!item || typeof item !== "object") return null;
    const filter = item as Record<string, unknown>;
    if (
      typeof filter.id !== "string" || !idPattern.test(filter.id) ||
      typeof filter.label !== "string" || !filter.label.trim() || filter.label.length > 80 ||
      typeof filter.source !== "string" || !sourcePattern.test(filter.source) ||
      typeof filter.type !== "string" || !types.has(filter.type as CatalogueFilterType) ||
      typeof filter.enabled !== "boolean" || !Number.isInteger(filter.order) || !Array.isArray(filter.options)
    ) return null;
    if ((filter.type === "price-range") !== (filter.source === "product.base_price")) return null;

    const options: CatalogueFilterOption[] = [];
    for (const optionValue of filter.options) {
      if (!optionValue || typeof optionValue !== "object") return null;
      const option = optionValue as Record<string, unknown>;
      if (
        typeof option.value !== "string" || !option.value.trim() || option.value.length > 100 ||
        typeof option.label !== "string" || !option.label.trim() || option.label.length > 80 ||
        typeof option.enabled !== "boolean" || !Number.isInteger(option.order)
      ) return null;
      options.push({ value: option.value.trim(), label: option.label.trim(), enabled: option.enabled, order: Number(option.order) });
    }
    if (new Set(options.map((option) => option.value)).size !== options.length) return null;

    let price: CatalogueFilterDefinition["price"];
    if (filter.type === "price-range") {
      if (!filter.price || typeof filter.price !== "object") return null;
      const p = filter.price as Record<string, unknown>;
      if (![p.min, p.max, p.step].every((n) => typeof n === "number" && Number.isFinite(n)) || Number(p.min) < 0 || Number(p.max) <= Number(p.min) || Number(p.step) <= 0) return null;
      price = { min: Number(p.min), max: Number(p.max), step: Number(p.step) };
    }

    filters.push({
      id: filter.id,
      label: filter.label.trim(),
      source: filter.source as CatalogueFilterSource,
      type: filter.type as CatalogueFilterType,
      enabled: filter.enabled,
      order: Number(filter.order),
      options: options.sort((a, b) => a.order - b.order),
      ...(price ? { price } : {}),
    });
  }

  if (new Set(filters.map((filter) => filter.id)).size !== filters.length) return null;
  return {
    category_slug: categorySlug,
    filters: normalizeCatalogueFilterOrder(filters.sort((a, b) => a.order - b.order)),
    is_active: row.is_active,
  };
}

export function validateFilterConfiguration(value: unknown, categorySlug: string) {
  const parsed = parseFilterConfiguration({ category_slug: categorySlug, is_active: true, filters: value }, categorySlug);
  if (!parsed) return { success: false as const, error: "Review the filter fields, options, and ordering." };
  return { success: true as const, filters: normalizeCatalogueFilterOrder(parsed.filters) };
}
