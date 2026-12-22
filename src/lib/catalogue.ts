import { createPublicClient } from "@/lib/supabase/public";
import { cacheLife, cacheTag } from "next/cache";
import {
  CATALOGUE_CATEGORIES_TAG,
  CATALOGUE_COLLECTIONS_TAG,
  CATALOGUE_FILTERS_TAG,
  CATALOGUE_PRODUCTS_TAG,
  NEW_ARRIVALS_TAG,
} from "@/lib/catalogue-cache";
import {
  getCatalogueColorFilterValues,
  normalizeCatalogueColorLabel,
  type CatalogueFilters,
} from "@/lib/catalogue-filters";
import {
  buildCatalogueProductSearchFilter,
  buildCatalogueSearchPattern,
} from "@/lib/catalogue-search-query";
import { runWithSharedSearchCache } from "@/lib/search-cache";
import type { CatalogueFilterConfiguration } from "@/lib/catalogue-filter-config";
import { parseFilterConfiguration } from "@/lib/catalogue-filter-config";

export interface CatalogueCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
}

export interface CatalogueCollection {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  banner_url: string | null;
}

export interface CatalogueProduct {
  id: string;
  slug: string;
  name: string;
  description: string;
  base_price: string | number;
  compare_at_price: string | number | null;
  categories: Pick<CatalogueCategory, "name" | "slug">;
  product_images: {
    image_url: string;
    alt_text: string;
    sort_order: number;
    is_primary: boolean;
  }[];
  product_variants: {
    size: string | null;
    color: string | null;
    stock_quantity: number;
  }[];
}

export interface ProductDetailVariant {
  id: string;
  sku: string;
  size: string | null;
  color: string | null;
  attributes: Record<string, unknown>;
  additional_price: string | number;
  stock_quantity: number;
  is_active: boolean;
  is_default: boolean;
}

export interface ProductDetail {
  id: string;
  slug: string;
  name: string;
  description: string;
  fabric: string | null;
  attributes: Record<string, unknown>;
  base_price: string | number;
  compare_at_price: string | number | null;
  categories: Pick<CatalogueCategory, "name" | "slug">;
  product_images: CatalogueProduct["product_images"];
  product_variants: ProductDetailVariant[];
}

export interface CataloguePageData {
  products: CatalogueProduct[];
  total: number;
  pageSize: number;
}

const pageSize = 12;

export interface CatalogueFacetValues {
  sizes: string[];
  colors: string[];
}

export async function getActiveCatalogueFacetValues(
  categorySlug: string | undefined,
  pinnedOnly = false,
): Promise<CatalogueFacetValues> {
  "use cache";
  cacheLife("minutes");
  cacheTag(
    CATALOGUE_PRODUCTS_TAG,
    pinnedOnly ? NEW_ARRIVALS_TAG : `catalogue:facets:${categorySlug?.slice(0, 220) ?? "all"}`,
  );

  const supabase = createPublicClient();
  let query = supabase
    .from("products")
    .select("categories!inner(slug,is_active),product_variants!inner(size,color,is_active)")
    .eq("categories.is_active", true)
    .eq("is_active", true)
    .eq("product_variants.is_active", true)
    .limit(10000);
  if (categorySlug) query = query.eq("categories.slug", categorySlug);
  if (pinnedOnly) query = query.eq("is_pinned", true);
  const { data, error } = await query.overrideTypes<
    { product_variants: { size: string | null; color: string | null; is_active: boolean }[] }[],
    { merge: false }
  >();

  if (error) {
    if (pinnedOnly && (error.code === "42703" || error.code === "PGRST204")) {
      return { sizes: [], colors: [] };
    }
    throwQueryError("catalogue filter values", error.message);
  }

  const sizes = new Set<string>();
  const colors = new Set<string>();
  for (const product of data ?? []) {
    for (const variant of product.product_variants) {
      if (variant.size?.trim()) sizes.add(variant.size.trim());
      if (variant.color?.trim()) colors.add(normalizeCatalogueColorLabel(variant.color));
    }
  }

  const preferredSizes = [
    "XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL", "5XL", "Free Size",
    "28", "30", "32", "34", "36", "38", "40", "42", "44", "46", "48",
  ];
  const sizesInCatalogue = [...sizes];
  sizesInCatalogue.sort((left, right) => {
    const leftIndex = preferredSizes.findIndex(
      (size) => size.toLowerCase() === left.toLowerCase(),
    );
    const rightIndex = preferredSizes.findIndex(
      (size) => size.toLowerCase() === right.toLowerCase(),
    );
    if (leftIndex !== -1 || rightIndex !== -1) {
      if (leftIndex === -1) return 1;
      if (rightIndex === -1) return -1;
      return leftIndex - rightIndex;
    }
    return left.localeCompare(right, undefined, { numeric: true, sensitivity: "base" });
  });

  return {
    sizes: sizesInCatalogue,
    colors: [...colors].sort((left, right) =>
      left.localeCompare(right, undefined, { sensitivity: "base" }),
    ),
  };
}

export async function getActiveCatalogueFilterConfiguration(categorySlug: string): Promise<CatalogueFilterConfiguration | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOGUE_FILTERS_TAG);
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("catalogue_filter_configurations")
    .select("category_slug,filters,is_active")
    .eq("category_slug", categorySlug)
    .eq("is_active", true)
    .maybeSingle();
  if (error) {
    if (error.code === "42P01" || error.code === "PGRST205") return null;
    throwQueryError("catalogue filter configuration", error.message);
  }
  if (!data) return null;
  const configuration = parseFilterConfiguration(data, categorySlug);
  if (!configuration) throw new Error(`Invalid filter configuration for category “${categorySlug}”.`);
  return configuration;
}

function throwQueryError(resource: string, message: string): never {
  throw new Error(`Failed to load ${resource}: ${message}`);
}

function buildProductQuery(
  supabase: ReturnType<typeof createPublicClient>,
  options: {
    filters: CatalogueFilters;
    configuration?: CatalogueFilterConfiguration | null;
    categorySlug?: string;
    collectionSlug?: string;
    pinnedOnly?: boolean;
  },
  head = false,
) {
  const { filters, categorySlug, collectionSlug, pinnedOnly } = options;
  const filterVariants = Boolean(
    filters.size ||
      filters.sizes.length > 0 ||
      filters.color ||
      (filters.attribute && filters.attributeValue) ||
      filters.inStock || Object.entries(filters.dynamic).some(([id, selected]) => {
        const filter = options.configuration?.filters.find((item) => item.id === id);
        return filter?.source.startsWith("variant.") && selected.values.length > 0;
      }),
  );
  const variantRelation = filterVariants
    ? "product_variants!inner(size,color,attributes,stock_quantity,is_active)"
    : "product_variants(size,color,attributes,stock_quantity,is_active)";
  const collectionRelation = collectionSlug
    ? "collection_products!inner(collections!inner(slug))"
    : "";
  const select = [
    "id",
    "slug",
    "name",
    "description",
    "base_price",
    "compare_at_price",
    "categories!inner(name,slug)",
    "product_images(image_url,alt_text,sort_order,is_primary)",
    variantRelation,
    collectionRelation,
  ]
    .filter(Boolean)
    .join(",");

  let query = supabase
    .from("products")
    .select(select, { count: "exact", head })
    .eq("is_active", true)
    .eq("categories.is_active", true);

  if (pinnedOnly) {
    query = query.eq("is_pinned", true);
  }
  if (filters.newArrivals) {
    query = query.eq("is_pinned", true);
  }
  if (categorySlug) {
    query = query.eq("categories.slug", categorySlug);
  }
  if (filters.category) {
    query = query.eq("categories.slug", filters.category);
  }
  if (pinnedOnly && filters.arrivalCategory) {
    if (filters.arrivalCategory === "jewellery") {
      query = query.eq("categories.slug", "jewellery");
    } else if (filters.arrivalCategory === "accessories") {
      query = query.eq("categories.slug", "accessories");
    } else {
      query = query.eq("categories.slug", "clothing");
      const typePatterns =
        filters.arrivalCategory === "kurta"
          ? ["kurta", "kurti"]
          : [filters.arrivalCategory];
      query = query.or(
        typePatterns
          .flatMap((type) => [
            `name.ilike.%${type}%`,
            `attributes->>product_type.ilike.%${type}%`,
          ])
          .join(","),
      );
    }
  }
  if (filters.clothingType) {
    const typePatterns =
      filters.clothingType === "kurta"
        ? ["kurta", "kurti"]
        : [filters.clothingType];
    query = query.or(
      typePatterns
        .flatMap((type) => [
          `name.ilike.%${type}%`,
          `attributes->>product_type.ilike.%${type}%`,
        ])
        .join(","),
    );
  }
  if (collectionSlug) {
    query = query.eq("collection_products.collections.slug", collectionSlug);
  }
  if (filters.minPrice !== undefined) {
    query = query.gte("base_price", filters.minPrice);
  }
  if (filters.maxPrice !== undefined) {
    query = query.lte("base_price", filters.maxPrice);
  }
  if (filters.size) {
    query = query
      .eq("product_variants.size", filters.size)
      .eq("product_variants.is_active", true);
  }
  if (filters.sizes.length) {
    query = query
      .in("product_variants.size", filters.sizes)
      .eq("product_variants.is_active", true);
  }
  if (filters.color) {
    query = query
      .in("product_variants.color", getCatalogueColorFilterValues(filters.color))
      .eq("product_variants.is_active", true);
  }
  if (filters.attribute && filters.attributeValue) {
    query = query.eq(
      `product_variants.attributes->>${filters.attribute}`,
      filters.attributeValue,
    );
  }
  if (filters.inStock) {
    query = query
      .eq("product_variants.is_active", true)
      .gt("product_variants.stock_quantity", 0);
  }

  for (const [id, selected] of Object.entries(filters.dynamic)) {
    const filter = options.configuration?.filters.find((item) => item.id === id && item.enabled);
    if (!filter) continue;
    if (filter.source === "product.base_price") {
      if (selected.minPrice !== undefined) query = query.gte("base_price", selected.minPrice);
      if (selected.maxPrice !== undefined) query = query.lte("base_price", selected.maxPrice);
    } else if (selected.values.length) {
      const values = selected.values;
      if (filter.source === "variant.size") {
        query = query.in("product_variants.size", values).eq("product_variants.is_active", true);
      } else if (filter.source === "variant.color") {
        query = query
          .in("product_variants.color", values.flatMap(getCatalogueColorFilterValues))
          .eq("product_variants.is_active", true);
      } else if (filter.source === "product.fabric") {
        query = query.in("fabric", values);
      } else if (filter.source.startsWith("product.attribute:")) {
        query = query.in(`attributes->>${filter.source.slice("product.attribute:".length)}`, values);
      } else if (filter.source.startsWith("variant.attribute:")) {
        query = query.in(`product_variants.attributes->>${filter.source.slice("variant.attribute:".length)}`, values).eq("product_variants.is_active", true);
      }
    }
  }

  if (filters.sort === "price-asc") {
    query = query
      .order("base_price", { ascending: true })
      .order("id", { ascending: true });
  } else if (filters.sort === "price-desc") {
    query = query
      .order("base_price", { ascending: false })
      .order("id", { ascending: false });
  } else {
    query = query
      .order("created_at", { ascending: false })
      .order("id", { ascending: false });
  }

  return query;
}

export async function getActiveCategories(): Promise<CatalogueCategory[]> {
  "use cache";
  cacheLife("days");
  cacheTag(CATALOGUE_CATEGORIES_TAG);

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id,name,slug,description,image_url")
    .eq("is_active", true)
    .order("name")
    .overrideTypes<CatalogueCategory[], { merge: false }>();

  if (error) {
    throwQueryError("categories", error.message);
  }

  return data ?? [];
}

export async function getActiveCategory(
  slug: string,
): Promise<CatalogueCategory | null> {
  "use cache";
  cacheLife("days");
  cacheTag(CATALOGUE_CATEGORIES_TAG, `catalogue:category:${slug.slice(0, 220)}`);

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id,name,slug,description,image_url")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle()
    .overrideTypes<CatalogueCategory | null, { merge: false }>();

  if (error) {
    throwQueryError("category", error.message);
  }

  return data;
}

export async function getActiveCollections(): Promise<CatalogueCollection[]> {
  "use cache";
  cacheLife("days");
  cacheTag(CATALOGUE_COLLECTIONS_TAG);

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("collections")
    .select("id,name,slug,description,banner_url")
    .eq("is_active", true)
    .order("name")
    .overrideTypes<CatalogueCollection[], { merge: false }>();

  if (error) {
    throwQueryError("collections", error.message);
  }

  return data ?? [];
}

export async function getActiveCollection(
  slug: string,
): Promise<CatalogueCollection | null> {
  "use cache";
  cacheLife("days");
  cacheTag(CATALOGUE_COLLECTIONS_TAG, `catalogue:collection:${slug.slice(0, 210)}`);

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("collections")
    .select("id,name,slug,description,banner_url")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle()
    .overrideTypes<CatalogueCollection | null, { merge: false }>();

  if (error) {
    throwQueryError("collection", error.message);
  }

  return data;
}

export async function getActiveProduct(
  slug: string,
): Promise<ProductDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOGUE_PRODUCTS_TAG, `catalogue:product:${slug.slice(0, 220)}`);

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("products")
    .select(
      [
        "id",
        "slug",
        "name",
        "description",
        "fabric",
        "attributes",
        "base_price",
        "compare_at_price",
        "categories!inner(name,slug)",
        "product_images(image_url,alt_text,sort_order,is_primary)",
        "product_variants(id,sku,size,color,attributes,additional_price,stock_quantity,is_active,is_default)",
      ].join(","),
    )
    .eq("slug", slug)
    .eq("is_active", true)
    .eq("categories.is_active", true)
    .maybeSingle()
    .overrideTypes<ProductDetail | null, { merge: false }>();

  if (error) {
    throwQueryError("product", error.message);
  }

  return data;
}

export async function getRelatedProducts(
  productId: string,
  categorySlug: string,
): Promise<CatalogueProduct[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOGUE_PRODUCTS_TAG, `catalogue:category:${categorySlug.slice(0, 220)}`);

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("products")
    .select(
      [
        "id",
        "slug",
        "name",
        "description",
        "base_price",
        "compare_at_price",
        "categories!inner(name,slug)",
        "product_images(image_url,alt_text,sort_order,is_primary)",
        "product_variants(size,color,stock_quantity)",
      ].join(","),
    )
    .eq("is_active", true)
    .eq("categories.slug", categorySlug)
    .eq("categories.is_active", true)
    .neq("id", productId)
    .order("created_at", { ascending: false })
    .limit(4)
    .overrideTypes<CatalogueProduct[], { merge: false }>();

  if (error) {
    throwQueryError("related products", error.message);
  }

  return data ?? [];
}

export async function searchProducts(
  query: string,
  limit = 48,
  options?: {
    filters?: Record<string, unknown>;
    sort?: string;
    page?: number;
  },
): Promise<CatalogueProduct[]> {
  const trimmed = query.trim().slice(0, 200);
  const effectiveLimit = !trimmed ? 12 : limit;

  return runWithSharedSearchCache(
    {
      query: trimmed,
      filters: options?.filters,
      sort: options?.sort,
      page: options?.page,
      limit: effectiveLimit,
    },
    async () => {
      const supabase = createPublicClient();

      const baseSelect = [
        "id",
        "slug",
        "name",
        "description",
        "base_price",
        "compare_at_price",
        "categories!inner(name,slug)",
        "product_images(image_url,alt_text,sort_order,is_primary)",
        "product_variants(size,color,stock_quantity)",
      ].join(",");

      if (!trimmed) {
        // Empty query → return most recently added active products (browse state)
        const { data, error } = await supabase
          .from("products")
          .select(baseSelect)
          .eq("is_active", true)
          .eq("categories.is_active", true)
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .limit(effectiveLimit)
          .overrideTypes<CatalogueProduct[], { merge: false }>();

        if (error) throwQueryError("recent products", error.message);
        return data ?? [];
      }

      // Search products by name, description, fabric
      const productSearchPromise = supabase
        .from("products")
        .select(baseSelect)
        .eq("is_active", true)
        .eq("categories.is_active", true)
        .or(buildCatalogueProductSearchFilter(trimmed))
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(effectiveLimit)
        .overrideTypes<CatalogueProduct[], { merge: false }>();

      // Find categories matching the query name
      const categorySearchPromise = supabase
        .from("categories")
        .select("slug")
        .eq("is_active", true)
        .ilike("name", buildCatalogueSearchPattern(trimmed));

      const [{ data: productData, error: productError }, { data: catData }] =
        await Promise.all([productSearchPromise, categorySearchPromise]);

      if (productError) throwQueryError("search products", productError.message);

      const productResults: CatalogueProduct[] = productData ?? [];
      const foundIds = new Set(productResults.map((p) => p.id));

      // If category names matched, also fetch products in those categories
      const catSlugs = (catData ?? []).map((c) => c.slug);
      if (catSlugs.length > 0) {
        const { data: catProducts } = await supabase
          .from("products")
          .select(baseSelect)
          .eq("is_active", true)
          .eq("categories.is_active", true)
          .in("categories.slug", catSlugs)
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .limit(effectiveLimit)
          .overrideTypes<CatalogueProduct[], { merge: false }>();

        for (const product of catProducts ?? []) {
          if (!foundIds.has(product.id)) {
            productResults.push(product);
            foundIds.add(product.id);
          }
        }
      }

      return productResults.slice(0, effectiveLimit);
    },
  );
}

export async function getPinnedNewArrivals(
  limit = 12,
): Promise<CatalogueProduct[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOGUE_PRODUCTS_TAG, NEW_ARRIVALS_TAG);

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("products")
    .select(
      [
        "id",
        "slug",
        "name",
        "description",
        "base_price",
        "compare_at_price",
        "categories!inner(name,slug)",
        "product_images(image_url,alt_text,sort_order,is_primary)",
        "product_variants(size,color,stock_quantity)",
      ].join(","),
    )
    .eq("is_active", true)
    .eq("categories.is_active", true)
    .eq("is_pinned", true)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit)
    .overrideTypes<CatalogueProduct[], { merge: false }>();

  if (error) {
    // Gracefully return empty if the is_pinned migration has not been applied yet.
    if (error.code === "42703" || error.code === "PGRST204") {
      return [];
    }
    throwQueryError("pinned new arrivals", error.message);
  }

  return data ?? [];
}

export async function getCatalogueProducts(options: {
  filters: CatalogueFilters;
  configuration?: CatalogueFilterConfiguration | null;
  categorySlug?: string;
  collectionSlug?: string;
  pinnedOnly?: boolean;
}): Promise<CataloguePageData & { redirectPage?: number }> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOGUE_PRODUCTS_TAG);
  if (options.pinnedOnly) {
    cacheTag(NEW_ARRIVALS_TAG);
  }

  const supabase = createPublicClient();
  const { filters } = options;
  const from = (filters.page - 1) * pageSize;
  const { data, error, count } = await buildProductQuery(supabase, options)
    .range(from, from + pageSize - 1)
    .overrideTypes<CatalogueProduct[], { merge: false }>();

  if (error) {
    if (options.pinnedOnly && (error.code === "42703" || error.code === "PGRST204")) {
      return { products: [], total: 0, pageSize };
    }
    if (error.code === "PGRST103") {
      const { count: total, error: countError } = await buildProductQuery(
        supabase,
        options,
        true,
      );

      if (countError) {
        throwQueryError("product count", countError.message);
      }

      const lastPage = Math.max(1, Math.ceil((total ?? 0) / pageSize));
      if (filters.page > lastPage) {
        return {
          products: [],
          total: total ?? 0,
          pageSize,
          redirectPage: lastPage,
        };
      }
    }

    throwQueryError("products", error.message);
  }

  return {
    products: data ?? [],
    total: count ?? 0,
    pageSize,
  };
}
