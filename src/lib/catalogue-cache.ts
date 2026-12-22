import "server-only";

import { revalidateTag } from "next/cache";
import { invalidateSharedSearchCache } from "./search-cache";

export const CATALOGUE_PRODUCTS_TAG = "catalogue:products";
export const CATALOGUE_CATEGORIES_TAG = "catalogue:categories";
export const CATALOGUE_COLLECTIONS_TAG = "catalogue:collections";
export const NEW_ARRIVALS_TAG = "catalogue:new-arrivals";
export const CATALOGUE_FILTERS_TAG = "catalogue:filters";
export const CATALOGUE_SEARCH_TAG = "catalogue:search";

/** Expire public product and search data immediately after a successful admin mutation. */
export function revalidatePublicCatalogue() {
  revalidateTag(CATALOGUE_PRODUCTS_TAG, { expire: 0 });
  revalidateTag(CATALOGUE_SEARCH_TAG, { expire: 0 });
  void invalidateSharedSearchCache();
}

/** Expire public category and search data immediately after a category change. */
export function revalidatePublicCategories() {
  revalidateTag(CATALOGUE_CATEGORIES_TAG, { expire: 0 });
  revalidateTag(CATALOGUE_SEARCH_TAG, { expire: 0 });
  void invalidateSharedSearchCache();
}
