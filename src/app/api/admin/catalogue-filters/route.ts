import { NextResponse, type NextRequest } from "next/server";
import { getAdminContext } from "@/lib/admin/get-admin-context";
import { isSameSiteRequest } from "@/lib/admin/is-same-site-request";
import { catalogueOptionExistsInProducts, validateFilterConfiguration, type CatalogueFilterDefinition, type CatalogueFilterProductRecord } from "@/lib/catalogue-filter-config";
import { CATALOGUE_FILTERS_TAG } from "@/lib/catalogue-cache";
import { revalidatePath, revalidateTag } from "next/cache";

export async function PUT(request: NextRequest) {
  if (!isSameSiteRequest(request)) return NextResponse.json({ error: "Request origin is not allowed." }, { status: 403 });
  const admin = await getAdminContext();
  if (!admin.user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  if (!admin.isAdmin) return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });

  const body = await request.json().catch(() => null) as { categorySlug?: unknown; filters?: unknown } | null;
  if (!body || typeof body.categorySlug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.categorySlug)) {
    return NextResponse.json({ error: "Choose a valid product category." }, { status: 400 });
  }
  const categorySlug = body.categorySlug;
  const validation = validateFilterConfiguration(body.filters, categorySlug);
  if (!validation.success) return NextResponse.json({ error: validation.error }, { status: 400 });

  const { data: category, error: categoryError } = await admin.supabase.from("categories").select("slug").eq("slug", categorySlug).maybeSingle();
  if (categoryError) return NextResponse.json({ error: "Unable to verify the selected category." }, { status: 500 });
  if (!category) return NextResponse.json({ error: "The selected category no longer exists." }, { status: 404 });

  const { data: current, error: currentError } = await admin.supabase
    .from("catalogue_filter_configurations").select("filters").eq("category_slug", categorySlug).maybeSingle()
    .overrideTypes<{ filters: CatalogueFilterDefinition[] } | null, { merge: false }>();
  if (currentError) return NextResponse.json({ error: "Unable to load the current filter settings." }, { status: 500 });

  const previousOptions = new Set((current?.filters ?? []).flatMap((filter) => filter.options.map((option) => `${filter.id}\u0000${filter.source}\u0000${option.value}`)));
  const newOptions = validation.filters.flatMap((filter) => filter.type === "price-range" ? [] : filter.options.filter((option) => !previousOptions.has(`${filter.id}\u0000${filter.source}\u0000${option.value}`)).map((option) => ({ filter, value: option.value })));
  if (newOptions.length) {
    const { data: catalog, error: catalogError } = await admin.supabase
      .from("products")
      .select("fabric,attributes,base_price,categories!inner(slug,is_active),product_variants(size,color,attributes,is_active)")
      .eq("categories.slug", categorySlug)
      .eq("categories.is_active", true)
      .eq("is_active", true)
      .limit(10000)
      .overrideTypes<CatalogueFilterProductRecord[], { merge: false }>();
    if (catalogError) return NextResponse.json({ error: "Unable to verify catalogue values. Please try again." }, { status: 500 });
    const invalid = newOptions.find(({ filter, value }) => !catalogueOptionExistsInProducts(filter.source, value, catalog ?? []));
    if (invalid) return NextResponse.json({ error: `“${invalid.value}” was not found in this category’s ${invalid.filter.source} data. Add it to a product or variant first.` }, { status: 400 });
  }

  const { error: saveError } = await admin.supabase.from("catalogue_filter_configurations").upsert({ category_slug: categorySlug, filters: validation.filters, is_active: true }, { onConflict: "category_slug" });
  if (saveError) return NextResponse.json({ error: "Unable to save filter settings. Confirm the database migration is applied and try again." }, { status: 500 });

  revalidateTag(CATALOGUE_FILTERS_TAG, { expire: 0 });
  revalidateTag("catalogue:products", { expire: 0 });
  revalidatePath(`/category/${categorySlug}`);
  return NextResponse.json({ ok: true });
}
