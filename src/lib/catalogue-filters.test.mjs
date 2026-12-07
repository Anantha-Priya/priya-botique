import assert from "node:assert/strict";
import test from "node:test";
import {
  buildCatalogueHref,
  getCatalogueColorFilterValues,
  normalizeCatalogueColorLabel,
  parseCatalogueFilters,
} from "./catalogue-filters.ts";

test("Silver filter includes the legacy sliver spelling and shows the corrected label", () => {
  assert.deepEqual(getCatalogueColorFilterValues("Silver"), [
    "Silver",
    "silver",
    "Sliver",
    "sliver",
  ]);
  assert.equal(normalizeCatalogueColorLabel("sliver"), "Silver");
  assert.deepEqual(getCatalogueColorFilterValues("Gold"), ["Gold"]);
});

test("catalogue filters validate values and use the first repeated parameter", () => {
  const filters = parseCatalogueFilters({
    category: ["clothing", "jewellery"],
    minPrice: "12.50",
    maxPrice: "-1",
    color: "  Maroon  ",
    attribute: "material",
    attributeValue: "Silk",
    clothingType: "kurta",
    sort: "not-a-sort",
    page: "0",
    inStock: "1",
    newArrivals: "1",
  });

  assert.deepEqual(filters, {
    category: "clothing",
    clothingType: "kurta",
    arrivalCategory: "",
    minPrice: 12.5,
    maxPrice: undefined,
    priceRange: "",
    size: "",
    sizes: [],
    color: "Maroon",
    attribute: "material",
    attributeValue: "Silk",
    inStock: true,
    newArrivals: true,
    sort: "newest",
    page: 1,
    dynamic: {},
  });
});

test("clothing size selections support multiple variants and are preserved in links", () => {
  const filters = parseCatalogueFilters({
    sizes: ["S", "M", "M"],
    clothingType: "lehenga",
  });

  assert.deepEqual(filters.sizes, ["S", "M"]);
  assert.equal(
    buildCatalogueHref("/category/clothing", filters, 1),
    "/category/clothing?clothingType=lehenga&sizes=S&sizes=M",
  );
});

test("new-arrival categories are validated and preserved in filter links", () => {
  const filters = parseCatalogueFilters({
    arrivalCategory: "jewellery",
    minPrice: "0",
    maxPrice: "100000",
    color: "Gold",
  });

  assert.equal(filters.arrivalCategory, "jewellery");
  assert.equal(
    buildCatalogueHref("/new-arrivals", filters, 1),
    "/new-arrivals?arrivalCategory=jewellery&minPrice=0&maxPrice=100000&color=Gold",
  );
  assert.equal(
    parseCatalogueFilters({ arrivalCategory: "invalid" }).arrivalCategory,
    "",
  );
});

test("category filters accept only enabled options and preserve selections in shared URLs", async () => {
  const { parseFilterConfiguration } = await import("./catalogue-filter-config.ts");
  const configuration = parseFilterConfiguration({
    category_slug: "clothing",
    is_active: true,
    filters: [{
      id: "material", label: "Material", source: "product.fabric", type: "checkbox",
      enabled: true, order: 0, options: [
        { value: "Silk", label: "Silk", enabled: true, order: 0 },
        { value: "Cotton", label: "Cotton", enabled: false, order: 1 },
      ],
    }],
  }, "clothing");
  assert.ok(configuration);
  const filters = parseCatalogueFilters({ "filter.material": ["Silk", "Cotton", "Unknown"] }, configuration);
  assert.deepEqual(filters.dynamic, { material: { values: ["Silk"] } });
  assert.equal(
    buildCatalogueHref("/category/clothing", filters, 2),
    "/category/clothing?filter.material=Silk&page=2",
  );
});

test("jewellery and accessories use independent category filter IDs", async () => {
  const { parseFilterConfiguration } = await import("./catalogue-filter-config.ts");
  for (const [category, filterId, value] of [
    ["jewellery", "jewellery-type", "Necklace"],
    ["accessories", "accessory-type", "Potli"],
  ]) {
    const configuration = parseFilterConfiguration({
      category_slug: category,
      is_active: true,
      filters: [{ id: filterId, label: "Type", source: "product.attribute:product_type", type: "dropdown", enabled: true, order: 0, options: [{ value, label: value, enabled: true, order: 0 }] }],
    }, category);
    assert.ok(configuration);
    assert.deepEqual(parseCatalogueFilters({ [`filter.${filterId}`]: value }, configuration).dynamic, { [filterId]: { values: [value] } });
  }
});

test("filter and option orders are normalized and empty storefront filters are hidden", async () => {
  const { getVisibleCatalogueFilters, parseFilterConfiguration, normalizeCatalogueFilterOrder } = await import("./catalogue-filter-config.ts");
  const configuration = parseFilterConfiguration({
    category_slug: "clothing",
    is_active: true,
    filters: [
      { id: "size", label: "Size", source: "variant.size", type: "multi-select", enabled: true, order: 0, options: [
        { value: "M", label: "M", enabled: true, order: 6 },
        { value: "S", label: "S", enabled: true, order: 6 },
      ] },
      { id: "material", label: "Material", source: "product.fabric", type: "dropdown", enabled: true, order: 0, options: [] },
      { id: "price", label: "Price", source: "product.base_price", type: "price-range", enabled: true, order: 2, options: [], price: { min: 0, max: 10000, step: 100 } },
    ],
  }, "clothing");
  assert.ok(configuration);
  assert.deepEqual(configuration.filters.map((filter) => filter.order), [0, 1, 2]);
  assert.deepEqual(configuration.filters[0].options.map((option) => option.order), [0, 1]);
  assert.deepEqual(getVisibleCatalogueFilters(configuration).map((filter) => filter.id), ["size", "price"]);
  assert.deepEqual(normalizeCatalogueFilterOrder(configuration.filters).map((filter) => filter.order), [0, 1, 2]);
});

test("new filter options are accepted only when exact active product data exists", async () => {
  const { catalogueOptionExistsInProducts } = await import("./catalogue-filter-config.ts");
  const products = [{
    fabric: "Silk",
    attributes: { product_type: "Saree" },
    base_price: 4500,
    product_variants: [
      { size: "S", color: "Maroon", attributes: { material: "Silk" }, is_active: true },
      { size: "XXL", color: "Gold", attributes: {}, is_active: false },
    ],
  }];
  assert.equal(catalogueOptionExistsInProducts("variant.size", "S", products), true);
  assert.equal(catalogueOptionExistsInProducts("variant.size", "XXL", products), false);
  assert.equal(catalogueOptionExistsInProducts("product.fabric", "Cotton", products), false);
});

test("pagination links preserve active filters without carrying the old page", () => {
  const filters = parseCatalogueFilters({
    category: "jewellery",
    minPrice: "100",
    size: "Free Size",
    attribute: "material",
    attributeValue: "Matte",
    sort: "price-asc",
    page: "3",
  });

  assert.equal(
    buildCatalogueHref("/shop", filters, 4),
    "/shop?category=jewellery&minPrice=100&size=Free+Size&attribute=material&attributeValue=Matte&sort=price-asc&page=4",
  );
  assert.equal(buildCatalogueHref("/shop", filters, 1), "/shop?category=jewellery&minPrice=100&size=Free+Size&attribute=material&attributeValue=Matte&sort=price-asc");
});

test("invalid slugs, prices, sorts, and oversized pages fall back safely", () => {
  const filters = parseCatalogueFilters({
    category: "../products",
    minPrice: "Infinity",
    maxPrice: "1.999",
    attribute: "admin",
    attributeValue: "Anything",
    sort: "random",
    page: "999999999999999999999",
  });

  assert.equal(filters.category, "");
  assert.equal(filters.minPrice, undefined);
  assert.equal(filters.maxPrice, undefined);
  assert.equal(filters.sort, "newest");
  assert.equal(filters.page, 1);
  assert.equal(filters.attribute, "");
  assert.equal(filters.attributeValue, "Anything");
});
