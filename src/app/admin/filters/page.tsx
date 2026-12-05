import type { Metadata } from "next";
import { FilterManagementEditor } from "@/components/admin/filter-management-editor";
import { getAdminContextForRender } from "@/lib/admin/get-admin-context";
import type { CatalogueFilterConfiguration } from "@/lib/catalogue-filter-config";

export const metadata: Metadata = { title: "Filter Management" };

export default async function AdminFiltersPage() {
  const { supabase } = await getAdminContextForRender();
  const [{ data: categories, error: categoriesError }, { data: configurations, error: configError }] = await Promise.all([
    supabase.from("categories").select("name,slug").order("name").overrideTypes<{ name: string; slug: string }[], { merge: false }>(),
    supabase.from("catalogue_filter_configurations").select("category_slug,filters,is_active").overrideTypes<CatalogueFilterConfiguration[], { merge: false }>(),
  ]);

  if (categoriesError) throw new Error(`Unable to load product categories: ${categoriesError.message}`);
  if (configError) throw new Error(`Unable to load filter settings: ${configError.message}`);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <div className="border-b border-border pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-burgundy">Storefront settings</p>
        <h1 className="mt-2 font-heading text-3xl font-medium text-foreground sm:text-4xl">Filter Management</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">Configure the filters customers see in each product category. Filter definitions reference the existing product and variant fields, so catalogue data remains the source of truth.</p>
      </div>
      {(categories ?? []).length ? <FilterManagementEditor categories={categories ?? []} initialConfigurations={configurations ?? []} /> : <p className="mt-8 rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">Create a product category before configuring storefront filters.</p>}
    </main>
  );
}
