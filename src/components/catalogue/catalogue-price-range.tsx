"use client";

import { useState } from "react";

interface CataloguePriceRangeProps {
  minPrice?: number;
  maxPrice?: number;
  minBound?: number;
  maxBound?: number;
  step?: number;
  parameterPrefix?: string;
}

export function CataloguePriceRange({
  minPrice: initialMinPrice,
  maxPrice: initialMaxPrice,
  minBound = 0,
  maxBound = 10000,
  step = 100,
  parameterPrefix = "",
}: CataloguePriceRangeProps) {
  const [minPrice, setMinPrice] = useState(
    Math.max(minBound, Math.min(initialMinPrice ?? minBound, maxBound)),
  );
  const [maxPrice, setMaxPrice] = useState(
    Math.max(minBound, Math.min(initialMaxPrice ?? maxBound, maxBound)),
  );

  function updateMinPrice(value: string) {
    const next = Math.min(maxBound, Math.max(minBound, Number(value) || 0));
    setMinPrice(Math.min(next, maxPrice));
  }

  function updateMaxPrice(value: string) {
    const next = Math.min(maxBound, Math.max(minBound, Number(value) || 0));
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
        max={maxBound}
        step={step}
        value={maxPrice}
        onChange={(event) => updateMaxPrice(event.currentTarget.value)}
        className="mt-2 h-2 w-full cursor-pointer accent-brand-burgundy"
      />
      <input type="hidden" name={parameterPrefix ? `${parameterPrefix}.min` : "minPrice"} value={minPrice} />
      <input type="hidden" name={parameterPrefix ? `${parameterPrefix}.max` : "maxPrice"} value={maxPrice} />
      <div className="mt-4 grid grid-cols-2 gap-3">
        <label className="grid gap-1 text-xs uppercase tracking-wide text-muted-foreground">
          From
          <input
            type="number"
            min={minBound}
            max={maxBound}
            step={step}
            value={minPrice}
            onChange={(event) => updateMinPrice(event.currentTarget.value)}
            className="h-10 min-w-0 rounded-md border border-border bg-white px-2 text-sm normal-case tracking-normal text-foreground focus:border-brand-burgundy focus:outline-none"
          />
        </label>
        <label className="grid gap-1 text-xs uppercase tracking-wide text-muted-foreground">
          To
          <input
            type="number"
            min={minBound}
            max={maxBound}
            step={step}
            value={maxPrice}
            onChange={(event) => updateMaxPrice(event.currentTarget.value)}
            className="h-10 min-w-0 rounded-md border border-border bg-white px-2 text-sm normal-case tracking-normal text-foreground focus:border-brand-burgundy focus:outline-none"
          />
        </label>
      </div>
    </div>
  );
}
