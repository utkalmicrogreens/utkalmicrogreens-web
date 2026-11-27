import React, { createContext, useContext, useEffect, useState } from 'react';
import { MicrogreenProduct, PackSize } from '../data/products';
import { useCatalog } from './CatalogContext';

export const FREE_DELIVERY_THRESHOLD_INR = 999;

export interface CartItem {
  productId: string;
  packSize: PackSize;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  subtotalINR: number;
  drawerOpen: boolean;
  lastAddedAt: number;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (productId: string, packSize: PackSize, quantity?: number) => void;
  updateQuantity: (productId: string, packSize: PackSize, quantity: number) => void;
  removeItem: (productId: string, packSize: PackSize) => void;
  clearCart: () => void;
  getProduct: (productId: string) => MicrogreenProduct | undefined;
  getItemQuantity: (productId: string, packSize: PackSize) => number;
}

const STORAGE_KEY = 'utkal-greens-cart-v1';

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { products } = useCatalog();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [lastAddedAt, setLastAddedAt] = useState(0);

  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const openDrawer = () => setDrawerOpen(true);
  const closeDrawer = () => setDrawerOpen(false);

  const getProduct = (productId: string) =>
    products.find((p) => p.id === productId);

  const getItemQuantity = (productId: string, packSize: PackSize) => {
    const found = items.find(
      (i) => i.productId === productId && i.packSize === packSize
    );
    return found ? found.quantity : 0;
  };

  const addItem = (productId: string, packSize: PackSize, quantity = 1) => {
    setItems((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === productId && i.packSize === packSize
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity };
        return next;
      }
      return [...prev, { productId, packSize, quantity }];
    });
    setLastAddedAt(Date.now());
  };

  const updateQuantity = (
    productId: string,
    packSize: PackSize,
    quantity: number
  ) => {
    if (quantity <= 0) {
      removeItem(productId, packSize);
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.productId === productId && i.packSize === packSize
          ? { ...i, quantity }
          : i
      )
    );
  };

  const removeItem = (productId: string, packSize: PackSize) => {
    setItems((prev) =>
      prev.filter(
        (i) => !(i.productId === productId && i.packSize === packSize)
      )
    );
  };

  const clearCart = () => setItems([]);

  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);

  const subtotalINR = items.reduce((sum, item) => {
    const product = getProduct(item.productId);
    if (!product) return sum;
    return sum + product.prices[item.packSize] * item.quantity;
  }, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        subtotalINR,
        drawerOpen,
        lastAddedAt,
        openDrawer,
        closeDrawer,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        getProduct,
        getItemQuantity,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within an CartProvider');
  }
  return ctx;
}
