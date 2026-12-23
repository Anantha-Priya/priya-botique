import { expect, test } from "@playwright/test";

test("home page renders its hero without browser errors", async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "Crafted to be remembered." }),
  ).toBeVisible();
  expect(consoleErrors, `Browser console errors:\n${consoleErrors.join("\n")}`).toEqual([]);
  expect(pageErrors, `Uncaught page errors:\n${pageErrors.join("\n")}`).toEqual([]);
});

test("product detail loads the isolated CI fixture", async ({ page }) => {
  await page.goto("/products/e2e-browser-product");

  await expect(
    page.getByRole("heading", { name: "E2E Browser Test Product" }),
  ).toBeVisible();
  await expect(page.getByText("Test fabric", { exact: true })).toBeVisible();
  await expect(page.getByText(/1,299(?:\.00)?/)).toBeVisible();
  await expect(page.getByText("5 in stock", { exact: true })).toBeVisible();
});

test("guest Add to Cart opens sign-in dialog without adding the product", async ({ page }) => {
  await page.goto("/products/e2e-browser-product");

  const addButton = page.getByRole("button", { name: "Add to Cart" });
  await expect(addButton).toBeEnabled();
  await addButton.click();

  const dialog = page.getByRole("dialog", { name: "Sign in to continue" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("link", { name: "Sign in" })).toHaveAttribute(
    "href",
    "/login?next=%2Fproducts%2Fe2e-browser-product",
  );
  await expect(addButton).toHaveText("Add to Cart");
  const persistedCart = await page.evaluate(() => {
    const value = window.localStorage.getItem("priya-cart-v2");
    return value ? JSON.parse(value) as { state?: { itemsByOwner?: Record<string, unknown[]> } } : null;
  });
  expect(persistedCart?.state?.itemsByOwner?.guest ?? []).toEqual([]);
});

test("search autocomplete renders deterministic mocked results", async ({ page }) => {
  await page.route("**/api/catalogue/search?**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        categories: [],
        products: [
          {
            id: "e2e-search-product-id",
            slug: "e2e-search-product",
            name: "Mocked Search Product",
            description: "Deterministic browser test result.",
            base_price: 999,
            compare_at_price: null,
            categories: { name: "Clothing", slug: "clothing" },
            product_images: [],
            product_variants: [],
          },
        ],
      }),
    });
  });

  await page.goto("/");
  const loadingOverlay = page.locator(
    '[role="status"][aria-label="Loading Priya Boutique"]',
  );
  await expect(loadingOverlay).toHaveAttribute("aria-hidden", "true");
  await page.getByRole("button", { name: "Search catalogue" }).click();
  await page.getByRole("searchbox", { name: "Search categories and products" }).fill("test mock");

  await expect(
    page.getByRole("link", { name: /Mocked Search Product/ }),
  ).toHaveAttribute("href", "/products/e2e-search-product");
});

test("contact validation shows errors and never calls the contact API", async ({ page }) => {
  let contactRequests = 0;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/contact") contactRequests += 1;
  });
  await page.addInitScript(() => {
    window.turnstile = {
      render: () => "e2e-turnstile-widget",
      reset: () => undefined,
      remove: () => undefined,
    };
  });

  await page.goto("/contact");
  await expect(
    page.getByRole("heading", { name: "Get in Touch" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Contact Us" }).click();

  const contactDialog = page.getByRole("dialog", { name: "Send Us a Message" });
  await expect(contactDialog).toBeVisible();
  await contactDialog.getByRole("button", { name: "Send Message" }).click();

  await expect(contactDialog.getByText("Enter your full name.", { exact: true })).toBeVisible();
  await expect(contactDialog.getByText("Enter a valid email address.", { exact: true })).toBeVisible();
  await expect(contactDialog.getByText("Choose a subject.", { exact: true })).toBeVisible();
  await expect(contactDialog.getByText("Message must be at least 10 characters.", { exact: true })).toBeVisible();
  expect(contactRequests).toBe(0);
});
