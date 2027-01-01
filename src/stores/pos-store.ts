import { create } from "zustand";
import type { Product } from "@/types/database";

export interface PosCartItem {
  product: Product;
  quantity: number;
}

interface PosState {
  items: PosCartItem[];
  additionalCharges: number;
  notes: string;
  addProduct: (product: Product) => { added: boolean; reason?: "out_of_stock" | "max_stock" };
  updateQuantity: (productId: string, quantity: number) => void;
  incrementQuantity: (productId: string) => boolean;
  decrementQuantity: (productId: string) => void;
  removeItem: (productId: string) => void;
  setAdditionalCharges: (amount: number) => void;
  setNotes: (notes: string) => void;
  clearCart: () => void;
}

export const usePosStore = create<PosState>((set, get) => ({
  items: [],
  additionalCharges: 0,
  notes: "",

  addProduct: (product) => {
    if (product.stock_quantity <= 0) {
      return { added: false, reason: "out_of_stock" };
    }
    const existing = get().items.find((i) => i.product.id === product.id);
    if (existing) {
      if (existing.quantity >= product.stock_quantity) {
        return { added: false, reason: "max_stock" };
      }
      set({
        items: get().items.map((i) =>
          i.product.id === product.id
            ? { ...i, product, quantity: i.quantity + 1 }
            : i
        ),
      });
      return { added: true };
    }

    set({ items: [...get().items, { product, quantity: 1 }] });
    return { added: true };
  },

  updateQuantity: (productId, quantity) => {
    if (quantity <= 0) {
      set({ items: get().items.filter((i) => i.product.id !== productId) });
      return;
    }
    set({
      items: get().items.map((i) => {
        if (i.product.id !== productId) return i;
        const clamped = Math.min(quantity, i.product.stock_quantity);
        return { ...i, quantity: clamped };
      }),
    });
  },

  incrementQuantity: (productId) => {
    const item = get().items.find((i) => i.product.id === productId);
    if (!item || item.quantity >= item.product.stock_quantity) return false;
    set({
      items: get().items.map((i) =>
        i.product.id === productId ? { ...i, quantity: i.quantity + 1 } : i
      ),
    });
    return true;
  },

  decrementQuantity: (productId) => {
    const item = get().items.find((i) => i.product.id === productId);
    if (!item) return;
    if (item.quantity <= 1) {
      set({ items: get().items.filter((i) => i.product.id !== productId) });
      return;
    }
    set({
      items: get().items.map((i) =>
        i.product.id === productId ? { ...i, quantity: i.quantity - 1 } : i
      ),
    });
  },

  removeItem: (productId) =>
    set({ items: get().items.filter((i) => i.product.id !== productId) }),

  setAdditionalCharges: (amount) =>
    set({ additionalCharges: Number.isFinite(amount) && amount >= 0 ? amount : 0 }),

  setNotes: (notes) => set({ notes }),

  clearCart: () => set({ items: [], additionalCharges: 0, notes: "" }),
}));
