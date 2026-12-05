import assert from "node:assert/strict";
import test from "node:test";
import { createProductSchema, slugifyProductName } from "./product-validation.ts";

test("slugifyProductName produces valid lowercase hyphenated slugs", () => {
  assert.equal(slugifyProductName("Banarasi Silk Anarkali!"), "banarasi-silk-anarkali");
  assert.equal(slugifyProductName("  Kundan   Pearl Jhumka  "), "kundan-pearl-jhumka");
});

test("clothing products require at least one enabled size", () => {
  const invalid = createProductSchema.safeParse({
    categorySlug: "clothing",
    name: "Silk Kurta",
    description: "Handwoven",
    price: 4500,
    material: "Mulberry Silk",
    color: "Burgundy",
    sizeStocks: [
      { size: "XS", enabled: false, stock: 0 },
      { size: "S", enabled: false, stock: 0 },
    ],
  });
  assert.equal(invalid.success, false);

  const valid = createProductSchema.safeParse({
    categorySlug: "clothing",
    name: "Silk Kurta",
    description: "Handwoven",
    price: 4500,
    material: "Mulberry Silk",
    color: "Burgundy",
    sizeStocks: [
      { size: "S", enabled: true, stock: 4 },
      { size: "M", enabled: true, stock: 0 },
    ],
  });
  assert.equal(valid.success, true);
});

test("jewellery and accessories do not require clothing sizes", () => {
  const jewellery = createProductSchema.safeParse({
    categorySlug: "jewellery",
    name: "Kundan Choker",
    description: "Bridal choker",
    price: 8900,
    material: "22k Gold-Plated Brass",
    color: "Gold",
    stockQuantity: 3,
  });
  assert.equal(jewellery.success, true);

  const accessories = createProductSchema.safeParse({
    categorySlug: "accessories",
    name: "Embroidered Potli",
    description: "Zari work potli",
    price: 2200,
    material: "Raw Silk",
    color: "Champagne",
    stockQuantity: 12,
  });
  assert.equal(accessories.success, true);
});

test("optional product type is trimmed and stored for category-type filtering", () => {
  const result = createProductSchema.safeParse({
    categorySlug: "jewellery",
    name: "Kundan Choker",
    price: 8900,
    material: "Gold-Plated Brass",
    color: "Gold",
    productType: " Necklace ",
    stockQuantity: 2,
  });
  assert.equal(result.success, true);
  assert.equal(result.data.productType, "Necklace");
});

test("pricing validation enforces mandatory selling price > 0 and optional original price > selling price", () => {
  // 1. Only selling price
  const onlySelling = createProductSchema.safeParse({
    categorySlug: "accessories",
    name: "Silk Stole",
    price: 1999,
    material: "Silk",
    color: "Ivory",
    stockQuantity: 5,
  });
  assert.equal(onlySelling.success, true);
  assert.equal(onlySelling.data.compareAtPrice, null);

  // 2. Selling price + valid original price
  const withDiscount = createProductSchema.safeParse({
    categorySlug: "accessories",
    name: "Silk Stole",
    price: 1999,
    compareAtPrice: 2499,
    material: "Silk",
    color: "Ivory",
    stockQuantity: 5,
  });
  assert.equal(withDiscount.success, true);
  assert.equal(withDiscount.data.compareAtPrice, 2499);

  // 3. Removing discount (null)
  const removedDiscount = createProductSchema.safeParse({
    categorySlug: "accessories",
    name: "Silk Stole",
    price: 1999,
    compareAtPrice: null,
    material: "Silk",
    color: "Ivory",
    stockQuantity: 5,
  });
  assert.equal(removedDiscount.success, true);
  assert.equal(removedDiscount.data.compareAtPrice, null);

  // 4. Reject selling price <= 0
  const zeroPrice = createProductSchema.safeParse({
    categorySlug: "accessories",
    name: "Silk Stole",
    price: 0,
    material: "Silk",
    color: "Ivory",
    stockQuantity: 5,
  });
  assert.equal(zeroPrice.success, false);

  // 5. Reject original price <= selling price
  const equalOriginal = createProductSchema.safeParse({
    categorySlug: "accessories",
    name: "Silk Stole",
    price: 1999,
    compareAtPrice: 1999,
    material: "Silk",
    color: "Ivory",
    stockQuantity: 5,
  });
  assert.equal(equalOriginal.success, false);

  const lowerOriginal = createProductSchema.safeParse({
    categorySlug: "accessories",
    name: "Silk Stole",
    price: 1999,
    compareAtPrice: 1500,
    material: "Silk",
    color: "Ivory",
    stockQuantity: 5,
  });
  assert.equal(lowerOriginal.success, false);
});
