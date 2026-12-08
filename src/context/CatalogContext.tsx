import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  BuyerFocus,
  FlavourProfile,
  MicrogreenProduct,
  PackSize,
  PRODUCTS,
} from '../data/products';
import { supabase } from '../lib/supabase';

export interface SiteSettings {
  heroHeadline: string;
  heroSubtext: string;
  dispatchNotice: string;
  announcementText: string;
  seoTitle: string;
  seoDescription: string;
  ga4MeasurementId: string;
}

export interface PromoCoupon {
  code: string;
  discountPercent: number;
  minOrderINR: number;
  description: string;
  active: boolean;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  heroHeadline:
    'Micro-greens grown to order for gyms, cafés, and kitchens across India.',
  heroSubtext:
    'Cut-to-order shoots harvested in 5–12 days and packed dry at 2°C–4°C. Supplied in 100 g, 500 g, and 1 kg packs across India.',
  dispatchNotice: 'India-only cold-packed dispatch',
  announcementText: 'Cut to order · Next harvest dispatch tomorrow 5:00 AM IST',
  seoTitle: 'Fresh Microgreens in Bhubaneswar & Pan-India | Utkal Microgreens',
  seoDescription:
    'Order fresh cut-to-order microgreens from Utkal Microgreens in Bhubaneswar, Odisha. Chilled 2°C–4°C delivery in 100 g, 500 g, and 1 kg packs for homes, gyms, cafés, and commercial kitchens.',
  ga4MeasurementId: '',
};

const DEFAULT_COUPONS: PromoCoupon[] = [
  {
    code: 'FRESH10',
    discountPercent: 10,
    minOrderINR: 499,
    description: '10% off first home or trial orders above ₹499',
    active: true,
  },
  {
    code: 'GYM15',
    discountPercent: 15,
    minOrderINR: 1500,
    description: '15% off bulk gym, café & kitchen orders above ₹1,500',
    active: true,
  },
];

interface DbProductRow {
  id: string;
  slug: string;
  name: string;
  botanical_name: string | null;
  harvest_days: string | null;
  shelf_life_days: string | null;
  storage_temp: string | null;
  flavour: string | null;
  flavour_note: string | null;
  description: string | null;
  key_nutrients: string[] | null;
  culinary_uses: string[] | null;
  buyer_focus: BuyerFocus[] | null;
  prices: Record<PackSize, number>;
  image: string;
  gallery: string[] | null;
  video_url: string | null;
  in_stock: boolean | null;
}

interface DbCouponRow {
  code: string;
  discount_percent: number;
  min_order_inr: number;
  description: string | null;
  active: boolean;
}

function mapDbProduct(row: DbProductRow): MicrogreenProduct {
  const fallback = PRODUCTS.find((p) => p.id === row.id);
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    botanicalName: row.botanical_name || fallback?.botanicalName || '',
    harvestDays: row.harvest_days || fallback?.harvestDays || '8–10 days',
    shelfLifeDays:
      row.shelf_life_days || fallback?.shelfLifeDays || '7–9 days refrigerated',
    storageTemp: row.storage_temp || fallback?.storageTemp || '2°C – 4°C',
    flavour:
      (row.flavour as FlavourProfile) || fallback?.flavour || 'Mild & Nutty',
    flavourNote: row.flavour_note || fallback?.flavourNote || '',
    description: row.description || fallback?.description || '',
    keyNutrients: Array.isArray(row.key_nutrients)
      ? row.key_nutrients
      : fallback?.keyNutrients || [],
    culinaryUses: Array.isArray(row.culinary_uses)
      ? row.culinary_uses
      : fallback?.culinaryUses || [],
    buyerFocus: Array.isArray(row.buyer_focus)
      ? row.buyer_focus
      : fallback?.buyerFocus || ['Gyms & Smoothies'],
    prices: row.prices || fallback?.prices || { '100g': 150, '500g': 650, '1kg': 1200 },
    stemColor: fallback?.stemColor || '#86b85a',
    leafColor: fallback?.leafColor || '#4d8c31',
    trayBg: fallback?.trayBg || '#e8efe2',
    image: row.image || fallback?.image || '/images/sunflower.webp',
    gallery: Array.isArray(row.gallery) && row.gallery.length > 0 ? row.gallery : undefined,
    videoUrl: row.video_url || undefined,
    inStock: row.in_stock !== false,
  };
}

function toDbProduct(p: MicrogreenProduct) {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    botanical_name: p.botanicalName,
    harvest_days: p.harvestDays,
    shelf_life_days: p.shelfLifeDays,
    storage_temp: p.storageTemp,
    flavour: p.flavour,
    flavour_note: p.flavourNote,
    description: p.description,
    key_nutrients: p.keyNutrients,
    culinary_uses: p.culinaryUses,
    buyer_focus: p.buyerFocus,
    prices: p.prices,
    image: p.image,
    gallery: p.gallery || [p.image],
    video_url: p.videoUrl || '',
    in_stock: p.inStock !== false,
    updated_at: new Date().toISOString(),
  };
}

interface CatalogContextValue {
  products: MicrogreenProduct[];
  settings: SiteSettings;
  coupons: PromoCoupon[];
  addProduct: (product: MicrogreenProduct) => void;
  updateProduct: (id: string, patch: Partial<MicrogreenProduct>) => void;
  toggleStock: (id: string) => void;
  deleteProduct: (id: string) => void;
  updateSettings: (patch: Partial<SiteSettings>) => void;
  addCoupon: (coupon: PromoCoupon) => void;
  toggleCoupon: (code: string) => void;
  deleteCoupon: (code: string) => void;
  resetCatalog: () => void;
}

const CATALOG_KEY = 'utkal-greens-catalog-v1';
const SETTINGS_KEY = 'utkal-greens-settings-v1';
const COUPONS_KEY = 'utkal-greens-coupons-v1';

const CatalogContext = createContext<CatalogContextValue | null>(null);

export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<MicrogreenProduct[]>(() => {
    try {
      const raw = localStorage.getItem(CATALOG_KEY);
      if (!raw) return PRODUCTS.map((p) => ({ ...p, inStock: true }));
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0
        ? parsed
        : PRODUCTS.map((p) => ({ ...p, inStock: true }));
    } catch {
      return PRODUCTS.map((p) => ({ ...p, inStock: true }));
    }
  });

  const [settings, setSettings] = useState<SiteSettings>(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [coupons, setCoupons] = useState<PromoCoupon[]>(() => {
    try {
      const raw = localStorage.getItem(COUPONS_KEY);
      if (!raw) return DEFAULT_COUPONS;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : DEFAULT_COUPONS;
    } catch {
      return DEFAULT_COUPONS;
    }
  });

  // Hydrate live products & coupons from Supabase Postgres on mount
  useEffect(() => {
    if (!supabase) return;
    let active = true;

    supabase
      .from('products')
      .select('*')
      .then(({ data, error }) => {
        if (!active || error || !data || data.length === 0) return;
        setProducts((data as DbProductRow[]).map(mapDbProduct));
      });

    supabase
      .from('coupons')
      .select('*')
      .order('code')
      .then(({ data, error }) => {
        if (!active || error || !data || data.length === 0) return;
        setCoupons(
          (data as DbCouponRow[]).map((row) => ({
            code: row.code,
            discountPercent: row.discount_percent,
            minOrderINR: row.min_order_inr,
            description: row.description || '',
            active: row.active,
          }))
        );
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CATALOG_KEY, JSON.stringify(products));
    } catch {
      // Ignore storage errors
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
    if (settings.seoTitle) {
      document.title = settings.seoTitle;
    }
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && settings.seoDescription) {
      metaDesc.setAttribute('content', settings.seoDescription);
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(COUPONS_KEY, JSON.stringify(coupons));
    } catch {
      // Ignore storage errors
    }
  }, [coupons]);

  const addProduct = (product: MicrogreenProduct) => {
    const withStock = { ...product, inStock: true };
    setProducts((prev) => [withStock, ...prev]);
    if (supabase) {
      void supabase.from('products').upsert(toDbProduct(withStock));
    }
  };

  const updateProduct = (id: string, patch: Partial<MicrogreenProduct>) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const merged = { ...p, ...patch };
        if (supabase) {
          void supabase.from('products').upsert(toDbProduct(merged));
        }
        return merged;
      })
    );
  };

  const toggleStock = (id: string) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const nextStock = p.inStock === false;
        if (supabase) {
          void supabase
            .from('products')
            .update({ in_stock: nextStock, updated_at: new Date().toISOString() })
            .eq('id', id);
        }
        return { ...p, inStock: nextStock };
      })
    );
  };

  const deleteProduct = (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    if (supabase) {
      void supabase.from('products').delete().eq('id', id);
    }
  };

  const updateSettings = (patch: Partial<SiteSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const addCoupon = (coupon: PromoCoupon) => {
    const cleanCode = coupon.code.trim().toUpperCase();
    if (!cleanCode) return;
    const normalized = { ...coupon, code: cleanCode };
    setCoupons((prev) => [
      normalized,
      ...prev.filter((c) => c.code !== cleanCode),
    ]);
    if (supabase) {
      void supabase.from('coupons').upsert({
        code: normalized.code,
        discount_percent: normalized.discountPercent,
        min_order_inr: normalized.minOrderINR,
        description: normalized.description,
        active: normalized.active,
      });
    }
  };

  const toggleCoupon = (code: string) => {
    setCoupons((prev) =>
      prev.map((c) => {
        if (c.code !== code) return c;
        const nextActive = !c.active;
        if (supabase) {
          void supabase
            .from('coupons')
            .update({ active: nextActive })
            .eq('code', code);
        }
        return { ...c, active: nextActive };
      })
    );
  };

  const deleteCoupon = (code: string) => {
    setCoupons((prev) => prev.filter((c) => c.code !== code));
    if (supabase) {
      void supabase.from('coupons').delete().eq('code', code);
    }
  };

  const resetCatalog = () => {
    setProducts(PRODUCTS.map((p) => ({ ...p, inStock: true })));
    setSettings(DEFAULT_SETTINGS);
    setCoupons(DEFAULT_COUPONS);
  };

  return (
    <CatalogContext.Provider
      value={{
        products,
        settings,
        coupons,
        addProduct,
        updateProduct,
        toggleStock,
        deleteProduct,
        updateSettings,
        addCoupon,
        toggleCoupon,
        deleteCoupon,
        resetCatalog,
      }}
    >
      {children}
    </CatalogContext.Provider>
  );
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) {
    throw new Error('useCatalog must be used within an CatalogProvider');
  }
  return ctx;
}
