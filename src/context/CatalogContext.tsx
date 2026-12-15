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

export type SettingsSyncStatus = 'loading' | 'shared' | 'local' | 'unavailable';

interface DbSiteSettingsRow {
  id: 'global';
  hero_headline: string;
  hero_subtext: string;
  dispatch_notice: string;
  announcement_text: string;
  seo_title: string;
  seo_description: string;
  ga4_measurement_id: string;
  revision: number;
  created_at: string;
  updated_at: string;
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

const SITE_SETTINGS_COLUMNS =
  'id,hero_headline,hero_subtext,dispatch_notice,announcement_text,seo_title,seo_description,ga4_measurement_id,revision,created_at,updated_at';

function mapDbSiteSettings(row: DbSiteSettingsRow): SiteSettings {
  return {
    heroHeadline: row.hero_headline,
    heroSubtext: row.hero_subtext,
    dispatchNotice: row.dispatch_notice,
    announcementText: row.announcement_text,
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    ga4MeasurementId: row.ga4_measurement_id,
  };
}

function toDbSiteSettings(settings: SiteSettings) {
  return {
    id: 'global' as const,
    hero_headline: settings.heroHeadline,
    hero_subtext: settings.heroSubtext,
    dispatch_notice: settings.dispatchNotice,
    announcement_text: settings.announcementText,
    seo_title: settings.seoTitle,
    seo_description: settings.seoDescription,
    ga4_measurement_id: settings.ga4MeasurementId,
  };
}

function readCachedSettings(): SiteSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

interface CatalogContextValue {
  products: MicrogreenProduct[];
  settings: SiteSettings;
  settingsSyncStatus: SettingsSyncStatus;
  settingsLoadError: string;
  coupons: PromoCoupon[];
  addProduct: (product: MicrogreenProduct) => Promise<CatalogMutationResult>;
  updateProduct: (id: string, patch: Partial<MicrogreenProduct>) => Promise<CatalogMutationResult>;
  toggleStock: (id: string) => Promise<CatalogMutationResult>;
  deleteProduct: (id: string) => Promise<CatalogMutationResult>;
  saveSettings: (patch: Partial<SiteSettings>) => Promise<{ ok: boolean; error?: string }>;
  addCoupon: (coupon: PromoCoupon) => Promise<CatalogMutationResult>;
  toggleCoupon: (code: string) => Promise<CatalogMutationResult>;
  deleteCoupon: (code: string) => Promise<CatalogMutationResult>;
}

export interface CatalogMutationResult { ok: boolean; error?: string }

function catalogMutationError(error: { message: string; code?: string } | null, fallback: string) {
  return error ? `${error.message}${error.code ? ` (${error.code})` : ''}` : fallback;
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

  const [settings, setSettings] = useState<SiteSettings>(readCachedSettings);
  const [settingsSyncStatus, setSettingsSyncStatus] = useState<SettingsSyncStatus>(
    supabase ? 'loading' : 'unavailable'
  );
  const [settingsLoadError, setSettingsLoadError] = useState('');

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
    const db = supabase;
    let active = true;
    const refreshProducts = async () => {
      const { data, error } = await db.from('products').select('*');
      if (active && !error && Array.isArray(data)) setProducts((data as DbProductRow[]).map(mapDbProduct));
    };
    const refreshCoupons = async () => {
      const { data, error } = await db.from('coupons').select('*').order('code');
      if (active && !error && Array.isArray(data)) setCoupons((data as DbCouponRow[]).map((row) => ({
        code: row.code,
        discountPercent: row.discount_percent,
        minOrderINR: row.min_order_inr,
        description: row.description || '',
        active: row.active,
      })));
    };
    const refreshSettings = async () => {
      try {
        const { data, error } = await db.from('site_settings').select(SITE_SETTINGS_COLUMNS).eq('id', 'global').maybeSingle();
        if (!active) return;
        if (error) {
          setSettingsSyncStatus('local');
          setSettingsLoadError('Shared settings could not be loaded. This browser copy is shown until the connection is restored.');
        } else if (data) {
          setSettings(mapDbSiteSettings(data as DbSiteSettingsRow));
          setSettingsSyncStatus('shared');
          setSettingsLoadError('');
        } else {
          setSettingsSyncStatus('local');
          setSettingsLoadError('Shared settings have not been saved yet. Save these settings from Website Controls to publish them for everyone.');
        }
      } catch {
        if (!active) return;
        setSettingsSyncStatus('local');
        setSettingsLoadError('Shared settings could not be loaded. This browser copy is shown until the connection is restored.');
      }
    };
    void refreshProducts();
    void refreshCoupons();
    void refreshSettings();
    const channel = db.channel('storefront-shared-data')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, () => void refreshProducts())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'coupons' }, () => void refreshCoupons())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_settings' }, () => void refreshSettings())
      .subscribe();

    return () => {
      active = false;
      void db.removeChannel(channel);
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

  const addProduct = async (product: MicrogreenProduct): Promise<CatalogMutationResult> => {
    if (!supabase) return { ok: false, error: 'Supabase is not configured; the product was not saved.' };
    const withStock = { ...product, inStock: true };
    const { data, error } = await supabase.from('products').insert(toDbProduct(withStock)).select('id').maybeSingle();
    if (error || !data) return { ok: false, error: catalogMutationError(error, 'Supabase did not confirm the product insert.') };
    setProducts((prev) => [withStock, ...prev]);
    return { ok: true };
  };

  const updateProduct = async (id: string, patch: Partial<MicrogreenProduct>): Promise<CatalogMutationResult> => {
    if (!supabase) return { ok: false, error: 'Supabase is not configured; the product was not saved.' };
    const current = products.find((item) => item.id === id);
    if (!current) return { ok: false, error: 'This product is no longer available. Refresh and try again.' };
    const merged = { ...current, ...patch };
    const { data, error } = await supabase.from('products').update(toDbProduct(merged)).eq('id', id).select('id').maybeSingle();
    if (error || !data) return { ok: false, error: catalogMutationError(error, 'No product was updated. Check your role and retry.') };
    setProducts((prev) => prev.map((item) => item.id === id ? merged : item));
    return { ok: true };
  };

  const toggleStock = async (id: string): Promise<CatalogMutationResult> => {
    if (!supabase) return { ok: false, error: 'Supabase is not configured; stock status was not changed.' };
    const current = products.find((item) => item.id === id);
    if (!current) return { ok: false, error: 'This product is no longer available. Refresh and try again.' };
    const nextStock = current.inStock === false;
    const { data, error } = await supabase.from('products').update({ in_stock: nextStock, updated_at: new Date().toISOString() }).eq('id', id).select('id').maybeSingle();
    if (error || !data) return { ok: false, error: catalogMutationError(error, 'No product was updated. Check your role and retry.') };
    setProducts((prev) => prev.map((item) => item.id === id ? { ...item, inStock: nextStock } : item));
    return { ok: true };
  };

  const deleteProduct = async (id: string): Promise<CatalogMutationResult> => {
    if (!supabase) return { ok: false, error: 'Supabase is not configured; the product was not deleted.' };
    const { data, error } = await supabase.from('products').delete().eq('id', id).select('id').maybeSingle();
    if (error || !data) return { ok: false, error: catalogMutationError(error, 'No product was deleted. Refresh and retry.') };
    setProducts((prev) => prev.filter((item) => item.id !== id));
    return { ok: true };
  };

  const saveSettings = async (patch: Partial<SiteSettings>) => {
    if (!supabase) {
      return {
        ok: false,
        error: 'Supabase is not configured, so shared settings cannot be saved.',
      };
    }

    try {
      const nextSettings = { ...settings, ...patch };
      const { data, error } = await supabase
        .from('site_settings')
        .upsert(toDbSiteSettings(nextSettings), { onConflict: 'id' })
        .select(SITE_SETTINGS_COLUMNS)
        .single();

      if (error || !data) {
        return {
          ok: false,
          error: error
            ? `${error.message}${error.code ? ` (${error.code})` : ''}`
            : 'Supabase did not return the saved storefront settings.',
        };
      }

      setSettings(mapDbSiteSettings(data as DbSiteSettingsRow));
      setSettingsSyncStatus('shared');
      setSettingsLoadError('');
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : 'Could not save shared storefront settings. Check your connection and try again.',
      };
    }
  };

  const addCoupon = async (coupon: PromoCoupon): Promise<CatalogMutationResult> => {
    if (!supabase) return { ok: false, error: 'Supabase is not configured; the coupon was not saved.' };
    const cleanCode = coupon.code.trim().toUpperCase();
    if (!cleanCode) return { ok: false, error: 'Enter a coupon code.' };
    const normalized = { ...coupon, code: cleanCode };
    const { data, error } = await supabase.from('coupons').insert({ code: normalized.code, discount_percent: normalized.discountPercent, min_order_inr: normalized.minOrderINR, description: normalized.description, active: normalized.active }).select('code').maybeSingle();
    if (error || !data) return { ok: false, error: catalogMutationError(error, 'Supabase did not confirm the coupon insert.') };
    setCoupons((prev) => [
      normalized,
      ...prev.filter((c) => c.code !== cleanCode),
    ]);
    return { ok: true };
  };

  const toggleCoupon = async (code: string): Promise<CatalogMutationResult> => {
    if (!supabase) return { ok: false, error: 'Supabase is not configured; coupon status was not changed.' };
    const current = coupons.find((coupon) => coupon.code === code);
    if (!current) return { ok: false, error: 'This coupon is no longer available. Refresh and try again.' };
    const nextActive = !current.active;
    const { data, error } = await supabase.from('coupons').update({ active: nextActive }).eq('code', code).select('code').maybeSingle();
    if (error || !data) return { ok: false, error: catalogMutationError(error, 'No coupon was updated. Check your role and retry.') };
    setCoupons((prev) => prev.map((coupon) => coupon.code === code ? { ...coupon, active: nextActive } : coupon));
    return { ok: true };
  };

  const deleteCoupon = async (code: string): Promise<CatalogMutationResult> => {
    if (!supabase) return { ok: false, error: 'Supabase is not configured; the coupon was not deleted.' };
    const { data, error } = await supabase.from('coupons').delete().eq('code', code).select('code').maybeSingle();
    if (error || !data) return { ok: false, error: catalogMutationError(error, 'No coupon was deleted. Refresh and retry.') };
    setCoupons((prev) => prev.filter((coupon) => coupon.code !== code));
    return { ok: true };
  };

  return (
    <CatalogContext.Provider
      value={{
        products,
        settings,
        settingsSyncStatus,
        settingsLoadError,
        coupons,
        addProduct,
        updateProduct,
        toggleStock,
        deleteProduct,
        saveSettings,
        addCoupon,
        toggleCoupon,
        deleteCoupon,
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
