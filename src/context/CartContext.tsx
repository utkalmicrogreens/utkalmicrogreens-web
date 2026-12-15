import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { MicrogreenProduct, PackSize } from '../data/products';
import {
  calculateCartPricing,
  CartItem,
  CartPricingSummary,
  FREE_DELIVERY_THRESHOLD_INR,
  getCartItemKey,
  normalizeCadence,
  normalizeOfferTag,
  OfferTag,
  PurchaseCadence,
} from '../lib/pricing';
import { useCatalog } from './CatalogContext';
import { posthog } from '../lib/posthog';

export { FREE_DELIVERY_THRESHOLD_INR };
export type { CartItem, OfferTag, PurchaseCadence };

export interface AddCartItemOptions {
  cadence?: PurchaseCadence;
  offerTag?: OfferTag;
}

interface CartContextValue {
  items: CartItem[];
  pricing: CartPricingSummary;
  totalCount: number;
  subtotalINR: number;
  drawerOpen: boolean;
  lastAddedAt: number;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (
    productId: string,
    packSize: PackSize,
    quantity?: number,
    options?: AddCartItemOptions
  ) => void;
  updateQuantity: (
    productId: string,
    packSize: PackSize,
    quantity: number,
    options?: AddCartItemOptions
  ) => void;
  removeItem: (
    productId: string,
    packSize: PackSize,
    options?: AddCartItemOptions
  ) => void;
  clearCart: () => void;
  getProduct: (productId: string) => MicrogreenProduct | undefined;
  getItemQuantity: (
    productId: string,
    packSize: PackSize,
    options?: AddCartItemOptions
  ) => number;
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
      if (!Array.isArray(parsed)) return [];
      return parsed.map((item: CartItem) => ({
        productId: item.productId,
        packSize: item.packSize,
        quantity: item.quantity,
        cadence: normalizeCadence(item.cadence),
        offerTag: normalizeOfferTag(item.offerTag),
      }));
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

  const getItemQuantity = (
    productId: string,
    packSize: PackSize,
    options?: AddCartItemOptions
  ) => {
    const targetKey = getCartItemKey(
      productId,
      packSize,
      options?.cadence,
      options?.offerTag
    );
    const found = items.find(
      (i) =>
        getCartItemKey(i.productId, i.packSize, i.cadence, i.offerTag) ===
        targetKey
    );
    return found ? found.quantity : 0;
  };

  const addItem = (
    productId: string,
    packSize: PackSize,
    quantity = 1,
    options?: AddCartItemOptions
  ) => {
    const cadence = normalizeCadence(options?.cadence);
    const offerTag = normalizeOfferTag(options?.offerTag);
    const targetKey = getCartItemKey(productId, packSize, cadence, offerTag);

    setItems((prev) => {
      const idx = prev.findIndex(
        (i) =>
          getCartItemKey(i.productId, i.packSize, i.cadence, i.offerTag) ===
          targetKey
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity };
        return next;
      }
      return [...prev, { productId, packSize, quantity, cadence, offerTag }];
    });
    setLastAddedAt(Date.now());
    posthog.capture('product_added_to_cart', {
      product_id: productId,
      pack_size: packSize,
      quantity,
      cadence,
      offer_tag: offerTag,
    });
  };

  const removeItem = (
    productId: string,
    packSize: PackSize,
    options?: AddCartItemOptions
  ) => {
    const targetKey = getCartItemKey(
      productId,
      packSize,
      options?.cadence,
      options?.offerTag
    );
    posthog.capture('product_removed_from_cart', {
      product_id: productId,
      pack_size: packSize,
    });
    setItems((prev) =>
      prev.filter(
        (i) =>
          getCartItemKey(i.productId, i.packSize, i.cadence, i.offerTag) !==
          targetKey
      )
    );
  };

  const updateQuantity = (
    productId: string,
    packSize: PackSize,
    quantity: number,
    options?: AddCartItemOptions
  ) => {
    if (quantity <= 0) {
      removeItem(productId, packSize, options);
      return;
    }
    const targetKey = getCartItemKey(
      productId,
      packSize,
      options?.cadence,
      options?.offerTag
    );
    setItems((prev) =>
      prev.map((i) =>
        getCartItemKey(i.productId, i.packSize, i.cadence, i.offerTag) ===
        targetKey
          ? { ...i, quantity }
          : i
      )
    );
  };

  const clearCart = () => setItems([]);

  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);

  const pricing = useMemo(
    () => calculateCartPricing(items, products),
    [items, products]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        pricing,
        totalCount,
        subtotalINR: pricing.subtotalINR,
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
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
