import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

const WISHLIST_KEY = 'utkal-greens-wishlist-v1';
const RECENT_KEY = 'utkal-greens-recent-v1';
const MAX_COMPARE = 3;
const MAX_RECENT = 4;

interface ShopPreferencesContextValue {
  wishlist: string[];
  recentlyViewed: string[];
  compareIds: string[];
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  recordRecentlyViewed: (slug: string) => void;
  toggleCompare: (productId: string) => void;
  isComparing: (productId: string) => boolean;
  removeCompare: (productId: string) => void;
  clearCompare: () => void;
}

const ShopPreferencesContext = createContext<ShopPreferencesContextValue | null>(null);

export function ShopPreferencesProvider({ children }: { children: React.ReactNode }) {
  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [recentlyViewed, setRecentlyViewed] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [compareIds, setCompareIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {
      // Ignore storage errors
    }
  }, [wishlist]);

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(recentlyViewed));
    } catch {
      // Ignore storage errors
    }
  }, [recentlyViewed]);

  const toggleWishlist = useCallback((productId: string) => {
    setWishlist((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [productId, ...prev]
    );
  }, []);

  const isWishlisted = useCallback(
    (productId: string) => wishlist.includes(productId),
    [wishlist]
  );

  const recordRecentlyViewed = useCallback((slug: string) => {
    if (!slug) return;
    setRecentlyViewed((prev) => {
      if (prev[0] === slug) return prev;
      return [slug, ...prev.filter((s) => s !== slug)].slice(0, MAX_RECENT);
    });
  }, []);

  const toggleCompare = useCallback((productId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= MAX_COMPARE) {
        return [...prev.slice(1), productId];
      }
      return [...prev, productId];
    });
  }, []);

  const isComparing = useCallback(
    (productId: string) => compareIds.includes(productId),
    [compareIds]
  );

  const removeCompare = useCallback((productId: string) => {
    setCompareIds((prev) => prev.filter((id) => id !== productId));
  }, []);

  const clearCompare = useCallback(() => setCompareIds([]), []);

  return (
    <ShopPreferencesContext.Provider
      value={{
        wishlist,
        recentlyViewed,
        compareIds,
        toggleWishlist,
        isWishlisted,
        recordRecentlyViewed,
        toggleCompare,
        isComparing,
        removeCompare,
        clearCompare,
      }}
    >
      {children}
    </ShopPreferencesContext.Provider>
  );
}

export function useShopPreferences() {
  const ctx = useContext(ShopPreferencesContext);
  if (!ctx) {
    throw new Error('useShopPreferences must be used within a ShopPreferencesProvider');
  }
  return ctx;
}
