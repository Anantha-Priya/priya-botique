"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { WishlistItem } from "@/types/wishlist";
import {
  applyToggleWishlist,
  isProductInWishlist,
} from "@/lib/wishlist-logic";

export interface WishlistStore {
  items: WishlistItem[];
  itemsByOwner: Record<string, WishlistItem[]>;
  ownerId: string | null;
  isHydrated: boolean;
  setOwner: (ownerId: string | null) => void;
  addItem: (item: Omit<WishlistItem, "addedAt">) => void;
  removeItem: (productId: string) => void;
  toggleItem: (item: Omit<WishlistItem, "addedAt">) => boolean;
  isInWishlist: (productId: string) => boolean;
  clearWishlist: () => void;
  setHydrated: (hydrated: boolean) => void;
  getTotalItems: () => number;
}

const safeStorage = createJSONStorage<WishlistStore>(() => {
  if (typeof window === "undefined") {
    return {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
    };
  }
  return window.localStorage;
});

function ownerKey(ownerId: string | null) {
  return ownerId ?? "guest";
}

export const useWishlistStore = create<WishlistStore>()(
  persist(
    (set, get) => ({
      items: [],
      itemsByOwner: {},
      ownerId: null,
      isHydrated: false,
      setOwner: (ownerId) => {
        if (ownerId === get().ownerId) return;
        const items = get().itemsByOwner[ownerKey(ownerId)] ?? [];
        set({ ownerId, items });
      },
      addItem: (candidate) => {
        const currentItems = get().items;
        if (!isProductInWishlist(currentItems, candidate.productId)) {
          const result = applyToggleWishlist(currentItems, candidate);
          const key = ownerKey(get().ownerId);
          set((state) => ({
            items: result.items,
            itemsByOwner: { ...state.itemsByOwner, [key]: result.items },
          }));
        }
      },
      removeItem: (productId) => {
        set((state) => {
          const items = state.items.filter((item) => item.productId !== productId);
          return {
            items,
            itemsByOwner: {
              ...state.itemsByOwner,
              [ownerKey(state.ownerId)]: items,
            },
          };
        });
      },
      toggleItem: (candidate) => {
        const currentItems = get().items;
        const result = applyToggleWishlist(currentItems, candidate);
        const key = ownerKey(get().ownerId);
        set((state) => ({
          items: result.items,
          itemsByOwner: { ...state.itemsByOwner, [key]: result.items },
        }));
        return result.added;
      },
      isInWishlist: (productId) => isProductInWishlist(get().items, productId),
      clearWishlist: () => {
        set((state) => ({
          items: [],
          itemsByOwner: {
            ...state.itemsByOwner,
            [ownerKey(state.ownerId)]: [],
          },
        }));
      },
      setHydrated: (hydrated) => {
        set({ isHydrated: hydrated });
      },
      getTotalItems: () => get().items.length,
    }),
    {
      name: "priya-wishlist-v2",
      storage: safeStorage,
      partialize: (state) => ({ itemsByOwner: state.itemsByOwner }) as WishlistStore,
      merge: (persistedState, currentState) => ({
        ...currentState,
        items: [],
        ownerId: null,
        itemsByOwner:
          (persistedState as Partial<WishlistStore> | undefined)?.itemsByOwner ?? {},
      }),
      version: 2,
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);
