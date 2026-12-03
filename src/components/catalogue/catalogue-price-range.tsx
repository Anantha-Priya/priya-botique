"use client";

import { useState } from "react";

interface CataloguePriceRangeProps {
  minPrice?: number;
  maxPrice?: number;
}

export function CataloguePriceRange({
  minPrice: initialMinPrice,
  maxPrice: initialMaxPrice,
}: CataloguePriceRangeProps) {
  const [minPrice, setMinPrice] = useState(
    Math.max(0, Math.min(initialMinPrice ?? 0, 10000)),
  );
  const [maxPrice, setMaxPrice] = useState(
    Math.max(0, Math.min(initialMaxPrice ?? 10000, 10000)),
  );

  function updateMinPrice(value: string) {
    const next = Math.min(10000, Math.max(0, Number(value) || 0));
    setMinPrice(Math.min(next, maxPrice));
  }

  function updateMaxPrice(value: string) {
    const next = Math.min(10000, Math.max(0, Number(value) || 0));
    setMaxPrice(Math.max(next, minPrice));
  }

  return (
    <div className="mt-4">
      <div className="flex justify-between text-xs text-brand-burgundy">
        <span>₹{minPrice.toLocaleString("en-IN")}</span>
        <span>₹{maxPrice.toLocaleString("en-IN")}</span>
      </div>
      <input
        aria-label="Maximum price"
        type="range"
        min={minPrice}
        max="10000"
        step="100"
        value={maxPrice}
        onChange={(event) => updateMaxPrice(event.currentTarget.value)}
        className="mt-2 h-2 w-full cursor-pointer accent-brand-burgundy"
      />
      <input type="hidden" name="minPrice" value={minPrice} />
      <input type="hidden" name="maxPrice" value={maxPrice} />
      <div className="mt-4 grid grid-cols-2 gap-3">
        <label className="grid gap-1 text-xs uppercase tracking-wide text-muted-foreground">
          From
          <input
            type="number"
            min="0"
            max="10000"
            step="100"
            value={minPrice}
            onChange={(event) => updateMinPrice(event.currentTarget.value)}
            className="h-10 min-w-0 rounded-md border border-border bg-white px-2 text-sm normal-case tracking-normal text-foreground focus:border-brand-burgundy focus:outline-none"
          />
        </label>
        <label className="grid gap-1 text-xs uppercase tracking-wide text-muted-foreground">
          To
          <input
            type="number"
            min="0"
            max="10000"
            step="100"
            value={maxPrice}
            onChange={(event) => updateMaxPrice(event.currentTarget.value)}
            className="h-10 min-w-0 rounded-md border border-border bg-white px-2 text-sm normal-case tracking-normal text-foreground focus:border-brand-burgundy focus:outline-none"
          />
        </label>
      </div>
    </div>
  );
}
