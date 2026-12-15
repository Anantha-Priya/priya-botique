const searchableProductColumns = ["name", "description", "fabric"] as const;

export function buildCatalogueSearchPattern(query: string): string {
  const escapedQuery = query.replace(/[\\%_]/g, "\\$&");
  return `%${escapedQuery}%`;
}

export function buildCatalogueProductSearchFilter(query: string): string {
  const pattern = buildCatalogueSearchPattern(query);
  const quotedPattern = `"${pattern
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')}"`;

  return searchableProductColumns
    .map((column) => `${column}.ilike.${quotedPattern}`)
    .join(",");
}
