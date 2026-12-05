"use client";

import { useMemo, useState } from "react";
import { Plus, Save, Trash2, ChevronUp, ChevronDown } from "lucide-react";
import { normalizeCatalogueFilterOrder, type CatalogueFilterConfiguration, type CatalogueFilterDefinition, type CatalogueFilterOption, type CatalogueFilterSource, type CatalogueFilterType } from "@/lib/catalogue-filter-config";

interface Category { slug: string; name: string }
interface Props { categories: Category[]; initialConfigurations: CatalogueFilterConfiguration[] }

const SOURCES: { value: CatalogueFilterSource; label: string }[] = [
  { value: "variant.size", label: "Variant size" },
  { value: "variant.color", label: "Variant colour" },
  { value: "product.fabric", label: "Product fabric / material" },
  { value: "product.attribute:material", label: "Product attribute: material" },
  { value: "variant.attribute:material", label: "Variant attribute: material" },
  { value: "product.attribute:jewellery_type", label: "Product attribute: jewellery type" },
  { value: "product.attribute:accessory_type", label: "Product attribute: accessory type" },
  { value: "product.base_price", label: "Product price" },
];
const TYPES: CatalogueFilterType[] = ["checkbox", "dropdown", "multi-select", "price-range"];

function newFilter(): CatalogueFilterDefinition {
  return { id: `filter-${crypto.randomUUID().slice(0, 8)}`, label: "New filter", source: "variant.color", type: "checkbox", enabled: true, order: 0, options: [] };
}

export function FilterManagementEditor({ categories, initialConfigurations }: Props) {
  const [selectedCategory, setSelectedCategory] = useState(categories[0]?.slug ?? "");
  const [configurations, setConfigurations] = useState(initialConfigurations.map((configuration) => ({
    ...configuration,
    filters: normalizeCatalogueFilterOrder(
      [...configuration.filters]
        .sort((left, right) => left.order - right.order)
        .map((filter) => ({
          ...filter,
          options: [...filter.options].sort((left, right) => left.order - right.order),
        })),
    ),
  })));
  const [status, setStatus] = useState<{ kind: "success" | "error" | "idle"; message: string }>({ kind: "idle", message: "" });
  const [saving, setSaving] = useState(false);
  const selected = useMemo(() => configurations.find((item) => item.category_slug === selectedCategory), [configurations, selectedCategory]);
  const filters = selected?.filters ?? [];

  function updateFilters(next: CatalogueFilterDefinition[]) {
    const normalized = normalizeCatalogueFilterOrder(next);
    setConfigurations((current) => {
      const existing = current.find((item) => item.category_slug === selectedCategory);
      const updated: CatalogueFilterConfiguration = { category_slug: selectedCategory, filters: normalized, is_active: true };
      return existing ? current.map((item) => item.category_slug === selectedCategory ? updated : item) : [...current, updated];
    });
  }

  function updateFilter(index: number, patch: Partial<CatalogueFilterDefinition>) {
    updateFilters(filters.map((filter, filterIndex) => filterIndex === index ? { ...filter, ...patch } : filter));
  }

  async function save() {
    setSaving(true); setStatus({ kind: "idle", message: "" });
    try {
      const response = await fetch("/api/admin/catalogue-filters", {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categorySlug: selectedCategory, filters }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error ?? "Unable to save filter settings.");
      setStatus({ kind: "success", message: "Filter settings saved and storefront cache refreshed." });
    } catch (error) {
      setStatus({ kind: "error", message: error instanceof Error ? error.message : "Unable to save filter settings." });
    } finally { setSaving(false); }
  }

  return (
    <section className="mt-8 rounded-2xl border border-border bg-card p-5 shadow-(--shadow-card) sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <label className="grid gap-2 text-sm font-semibold text-foreground">Product category
          <select value={selectedCategory} onChange={(event) => setSelectedCategory(event.currentTarget.value)} className="h-11 min-w-56 rounded-lg border border-border bg-background px-3 font-normal">
            {categories.map((category) => <option key={category.slug} value={category.slug}>{category.name}</option>)}
          </select>
        </label>
        <button type="button" onClick={() => updateFilters([...filters, newFilter()])} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-4 text-sm font-semibold text-brand-burgundy hover:bg-brand-beige/50"><Plus className="size-4" />Add filter</button>
      </div>
      <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">Filter values must already exist in this category’s product or variant data. Add the value to a product first; this prevents a storefront option from filtering against a field your catalogue does not contain.</p>

      <div className="mt-6 space-y-4">
        {filters.map((filter, index) => (
          <article key={filter.id} className="rounded-xl border border-border bg-background p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label className="grid gap-1.5 text-xs font-semibold text-muted-foreground">Filter label<input value={filter.label} onChange={(event) => updateFilter(index, { label: event.currentTarget.value })} maxLength={80} className="h-10 rounded-lg border border-border bg-card px-3 text-sm font-normal text-foreground" /></label>
                <label className="grid gap-1.5 text-xs font-semibold text-muted-foreground">Product data field<input list="catalogue-filter-sources" value={filter.source} onChange={(event) => updateFilter(index, { source: event.currentTarget.value as CatalogueFilterSource })} placeholder="product.attribute:your_key" className="h-10 rounded-lg border border-border bg-card px-3 text-sm font-normal text-foreground" /><datalist id="catalogue-filter-sources">{SOURCES.map((source) => <option key={source.value} value={source.value}>{source.label}</option>)}</datalist></label>
                <label className="grid gap-1.5 text-xs font-semibold text-muted-foreground">Control type<select value={filter.type} onChange={(event) => updateFilter(index, { type: event.currentTarget.value as CatalogueFilterType })} className="h-10 rounded-lg border border-border bg-card px-3 text-sm font-normal text-foreground">{TYPES.map((type) => <option key={type} value={type}>{type === "price-range" ? "Price range" : type[0].toUpperCase() + type.slice(1)}</option>)}</select></label>
                <label className="flex min-h-10 items-center gap-2 self-end text-sm font-medium"><input type="checkbox" checked={filter.enabled} onChange={(event) => updateFilter(index, { enabled: event.currentTarget.checked })} className="size-4 accent-brand-burgundy" />Enabled on storefront</label>
              </div>
              <div className="flex items-center gap-1">
                <button type="button" aria-label="Move filter up" disabled={index === 0} onClick={() => { const copy = [...filters]; [copy[index - 1], copy[index]] = [copy[index], copy[index - 1]]; updateFilters(copy); }} className="rounded-md p-2 text-muted-foreground hover:bg-secondary disabled:opacity-30"><ChevronUp className="size-4" /></button>
                <button type="button" aria-label="Move filter down" disabled={index === filters.length - 1} onClick={() => { const copy = [...filters]; [copy[index + 1], copy[index]] = [copy[index], copy[index + 1]]; updateFilters(copy); }} className="rounded-md p-2 text-muted-foreground hover:bg-secondary disabled:opacity-30"><ChevronDown className="size-4" /></button>
                <button type="button" onClick={() => { if (window.confirm(`Delete the “${filter.label}” filter and all its options?`)) updateFilters(filters.filter((_, i) => i !== index)); }} className="inline-flex items-center gap-1 rounded-md px-2 py-2 text-xs font-semibold text-destructive hover:bg-destructive/10"><Trash2 className="size-4" />Delete</button>
              </div>
            </div>

            {filter.type === "price-range" ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {(["min", "max", "step"] as const).map((field) => <label key={field} className="grid gap-1.5 text-xs font-semibold capitalize text-muted-foreground">Price {field}<input type="number" min={field === "min" ? 0 : 1} value={filter.price?.[field] ?? (field === "min" ? 0 : field === "max" ? 100000 : 500)} onChange={(event) => updateFilter(index, { price: { min: filter.price?.min ?? 0, max: filter.price?.max ?? 100000, step: filter.price?.step ?? 500, [field]: Number(event.currentTarget.value) } })} className="h-10 rounded-lg border border-border bg-card px-3 text-sm font-normal text-foreground" /></label>)}
              </div>
            ) : (
              <div className="mt-5 border-t border-border pt-4">
                <div className="mb-3 flex items-center justify-between gap-3"><h3 className="text-sm font-semibold">Filter options</h3><button type="button" onClick={() => updateFilter(index, { options: [...filter.options, { value: "", label: "", enabled: true, order: filter.options.length }] })} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-brand-burgundy hover:bg-brand-beige/50"><Plus className="size-3.5" />Add option</button></div>
                {filter.options.length ? <div className="space-y-2">{filter.options.map((option, optionIndex) => <OptionEditor key={`${filter.id}-${optionIndex}`} option={option} index={optionIndex} count={filter.options.length} onChange={(patch) => updateFilter(index, { options: filter.options.map((item, i) => i === optionIndex ? { ...item, ...patch } : item) })} onMove={(direction) => { const copy = [...filter.options]; const next = optionIndex + direction; [copy[optionIndex], copy[next]] = [copy[next], copy[optionIndex]]; updateFilter(index, { options: copy.map((item, i) => ({ ...item, order: i })) }); }} onDelete={() => { if (window.confirm(`Delete the “${option.label || option.value || "new option"}” option?`)) updateFilter(index, { options: filter.options.filter((_, i) => i !== optionIndex) }); }} />)}</div> : <p className="text-xs text-muted-foreground">No options configured.</p>}
              </div>
            )}
          </article>
        ))}
        {!filters.length ? <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No filters configured for this category. Add a filter to begin.</div> : null}
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-border pt-5">
        <button type="button" disabled={saving || !selectedCategory} onClick={save} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-burgundy px-5 text-sm font-semibold text-white hover:bg-brand-burgundy/90 disabled:opacity-60"><Save className="size-4" />{saving ? "Saving…" : "Save filter settings"}</button>
        {status.message ? <p role={status.kind === "error" ? "alert" : "status"} className={`text-sm ${status.kind === "error" ? "text-destructive" : "text-emerald-700"}`}>{status.message}</p> : null}
      </div>
    </section>
  );
}

function OptionEditor({ option, index, count, onChange, onMove, onDelete }: { option: CatalogueFilterOption; index: number; count: number; onChange: (patch: Partial<CatalogueFilterOption>) => void; onMove: (direction: -1 | 1) => void; onDelete: () => void }) {
  return <div className="grid items-end gap-2 rounded-lg bg-secondary/50 p-3 sm:grid-cols-[1fr_1fr_auto_auto]">
    <label className="grid gap-1 text-[11px] font-semibold text-muted-foreground">Option label<input value={option.label} onChange={(event) => onChange({ label: event.currentTarget.value })} maxLength={80} placeholder="For example: Rose gold" className="h-9 rounded-md border border-border bg-card px-2.5 text-sm font-normal text-foreground" /></label>
    <label className="grid gap-1 text-[11px] font-semibold text-muted-foreground">Exact product value<input value={option.value} onChange={(event) => onChange({ value: event.currentTarget.value })} maxLength={100} placeholder="Must match existing catalog data" className="h-9 rounded-md border border-border bg-card px-2.5 text-sm font-normal text-foreground" /></label>
    <div className="flex min-h-9 items-center gap-2"><input type="checkbox" checked={option.enabled} onChange={(event) => onChange({ enabled: event.currentTarget.checked })} className="size-4 accent-brand-burgundy" /><span className="text-xs">Enabled</span></div>
    <div className="flex items-center"><button type="button" aria-label="Move option up" disabled={index === 0} onClick={() => onMove(-1)} className="rounded p-1.5 hover:bg-secondary disabled:opacity-30"><ChevronUp className="size-4" /></button><button type="button" aria-label="Move option down" disabled={index === count - 1} onClick={() => onMove(1)} className="rounded p-1.5 hover:bg-secondary disabled:opacity-30"><ChevronDown className="size-4" /></button><button type="button" aria-label="Delete option" onClick={onDelete} className="rounded p-1.5 text-destructive hover:bg-destructive/10"><Trash2 className="size-4" /></button></div>
  </div>;
}
