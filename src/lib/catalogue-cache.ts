import "server-only";

import { revalidateTag } from "next/cache";

export const CATALOGUE_PRODUCTS_TAG = "catalogue:products";
export const CATALOGUE_CATEGORIES_TAG = "catalogue:categories";
export const CATALOGUE_COLLECTIONS_TAG = "catalogue:collections";
export const NEW_ARRIVALS_TAG = "catalogue:new-arrivals";
export const CATALOGUE_FILTERS_TAG = "catalogue:filters";

/** Expire public product data immediately after a successful admin mutation. */
export function revalidatePublicCatalogue() {
  revalidateTag(CATALOGUE_PRODUCTS_TAG, { expire: 0 });
}
