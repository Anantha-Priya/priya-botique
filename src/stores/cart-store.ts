"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { CartItem } from "@/types/cart";
import {
  applyAddItem,
  applyRemoveItem,
  applyUpdateQuantity,
  calculateCartItemCount,
  calculateCartSubtotal,
} from "@/lib/cart-logic";

export interface AddItemFeedback {
  success: boolean;
  status: "added" | "updated" | "out_of_stock" | "limit_reached";
  message: string;
}

export interface CartStore {
  items: CartItem[];
  itemsByOwner: Record<string, CartItem[]>;
  ownerId: string | null;
  isHydrated: boolean;
  setOwner: (ownerId: string | null) => void;
  addItem: (item: Omit<CartItem, "id">) => AddItemFeedback;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  setHydrated: (hydrated: boolean) => void;
  getTotalItems: () => number;
  getSubtotal: () => number;
}

const safeStorage = createJSONStorage<CartStore>(() => {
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

export const useCartStore = create<CartStore>()(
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
      addItem: (item) => {
        const currentItems = get().items;
        const result = applyAddItem(currentItems, item);
        const key = ownerKey(get().ownerId);
        set((state) => ({
          items: result.items,
          itemsByOwner: { ...state.itemsByOwner, [key]: result.items },
        }));

        if (result.status === "out_of_stock") {
          return {
            success: false,
            status: result.status,
            message: "This product is currently out of stock.",
          };
        }
        if (result.status === "limit_reached") {
          return {
            success: false,
            status: result.status,
            message: `You already have the maximum available stock (${item.stockLimit}) in your cart.`,
          };
        }
        if (result.status === "updated") {
          return {
            success: true,
            status: result.status,
            message: "Cart quantity updated.",
          };
        }
        return {
          success: true,
          status: result.status,
          message: "Added to cart.",
        };
      },
      removeItem: (id) => {
        set((state) => {
          const items = applyRemoveItem(state.items, id);
          return {
            items,
            itemsByOwner: {
              ...state.itemsByOwner,
              [ownerKey(state.ownerId)]: items,
            },
          };
        });
      },
      updateQuantity: (id, quantity) => {
        set((state) => {
          const items = applyUpdateQuantity(state.items, id, quantity);
          return {
            items,
            itemsByOwner: {
              ...state.itemsByOwner,
              [ownerKey(state.ownerId)]: items,
            },
          };
        });
      },
      clearCart: () => {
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
      getTotalItems: () => calculateCartItemCount(get().items),
      getSubtotal: () => calculateCartSubtotal(get().items),
    }),
    {
      name: "priya-cart-v2",
      storage: safeStorage,
      partialize: (state) => ({ itemsByOwner: state.itemsByOwner }) as CartStore,
      merge: (persistedState, currentState) => ({
        ...currentState,
        items: [],
        ownerId: null,
        itemsByOwner:
          (persistedState as Partial<CartStore> | undefined)?.itemsByOwner ?? {},
      }),
      version: 2,
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);
