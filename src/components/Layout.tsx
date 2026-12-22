import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Clock,
  Heart,
  Home,
  Leaf,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Package,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  ThermometerSnowflake,
  TrendingUp,
  Truck,
  User,
  Weight,
  X,
} from './icons/FarmIcons';
import { useCart } from '../context/CartContext';
import { isStaffRole, ROLE_META, useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { useShopPreferences } from '../context/ShopPreferencesContext';
import { useLocationPin } from '../context/LocationContext';
import { useToast } from '../context/ToastContext';
import { formatINR } from '../data/products';
import { BRAND_PROMISES } from '../data/policies';
import { matchesProductQuery } from '../data/searchSynonyms';
import { supabase } from '../lib/supabase';
import { validateEmail } from '../lib/emailValidator';
const CartDrawer = lazy(() => import('./CartDrawer').then(({ CartDrawer }) => ({ default: CartDrawer })));
import { FloatingCartBar } from './FloatingCartBar';
import { LiveOrderAlertBanner } from './admin/LiveOrderAlertBanner';
import { ScrollToTopButton } from './ScrollToTopButton';
import { PaymentBadges } from './icons/PaymentBadges';
import { WmContainer } from './ui/WatermelonContainer';
import utkalLogo from '../assets/utkal-logo-small.webp';

const CATEGORY_MENU = [
  {
    label: 'Mild & Nutty',
    detail: 'Sunflower · Broccoli · Amaranth',
    to: '/shop?flavour=Mild+%26+Nutty',
    icon: '/images/category-icons/mild-nutty.png',
  },
  {
    label: 'Peppery & Sharp',
    detail: 'Radish · Mustard · Methi',
    to: '/shop?flavour=Peppery+%26+Sharp',
    icon: '/images/category-icons/peppery-sharp.png',
  },
  {
    label: 'Sweet & Fresh',
    detail: 'Pea Shoots · Wheatgrass',
    to: '/shop?flavour=Sweet+%26+Fresh',
    icon: '/images/category-icons/sweet-fresh.png',
  },
  {
    label: '100 g Trial Punnets',
    detail: 'Try a single variety',
    to: '/shop?pack=100g',
    icon: '/images/category-icons/trial-punnets.png',
  },
  {
    label: '500 g Kitchen Packs',
    detail: 'Daily home & café use',
    to: '/shop?pack=500g',
    icon: '/images/category-icons/kitchen-packs.png',
  },
  {
    label: '1 kg Bulk Trays',
    detail: 'Gyms & commercial kitchens',
    to: '/shop?pack=1kg',
    icon: '/images/category-icons/bulk-trays.png',
  },
];

const SECONDARY_NAV_LINKS = [
  { to: '/shop', label: 'Shop All' },
  { to: '/#starter-boxes', label: 'Starter Boxes' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/about', label: 'Visit Our Farm' },
  { to: '/policies', label: 'Food Policies' },
  { to: '/contact', label: 'Stores & Support' },
];

const MOBILE_NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/shop', label: 'Shop All Micro-Greens' },
  { to: '/orders', label: 'My Orders & Tracking' },
  { to: '/gyms-and-kitchens', label: 'Bulk B2B & Weekly Supply' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/about', label: 'About Our Farm' },
  { to: '/contact', label: 'Contact & Support' },
];

const TRENDING_SEARCHES = [
  'Broccoli',
  'Sunflower',
  'Crimson Radish',
  'Methi',
  'Pea Shoots',
  'Wheatgrass',
];

function BrandLockup({ variant = 'horizontal' }: { variant?: 'horizontal' | 'compact' | 'seal' }) {
  if (variant === 'seal') {
    return <img src={utkalLogo} alt="Utkal Microgreens" width={112} height={112}
      className="-mx-3 -my-2 mix-blend-multiply" />;
  }

  return (
    <span className="inline-flex items-center gap-2 text-forest">
      <img src="/utkal-emblem.svg" alt="Utkal Microgreens" width={48} height={48}
        className="size-12 lg:size-14 mix-blend-multiply" />
      {variant === 'horizontal' && (
        <span aria-hidden="true" className="flex flex-col leading-none font-bold">
          <span className="text-[16px] lg:text-lg tracking-[0.06em]">UTKAL</span>
          <span className="mt-1 text-[9px] lg:text-[10px] tracking-[0.1em]">MICROGREENS</span>
        </span>
      )}
    </span>
  );
}

export function Layout() {
  const { totalCount, openDrawer, lastAddedAt, drawerOpen } = useCart();
  const [cartLoaded, setCartLoaded] = useState(false);
  useEffect(() => { if (drawerOpen) setCartLoaded(true); }, [drawerOpen]);
  const { user, logout } = useAuth();
  const { products, settings } = useCatalog();
  const { wishlist } = useShopPreferences();
  const { pinCode, deliveryInfo, updatePinCode } = useLocationPin();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const hideMobileBottomNav =
    location.pathname.startsWith('/product/') ||
    location.pathname.startsWith('/admin/products/');

  const [mobileOpen, setMobileOpen] = useState(false);
  const [headerQuery, setHeaderQuery] = useState('');
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [mobileSearchFocused, setMobileSearchFocused] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [pinPopoverOpen, setPinPopoverOpen] = useState(false);
  const [pinDraft, setPinDraft] = useState(pinCode);
  const [pinError, setPinError] = useState('');
  const [alertEmail, setAlertEmail] = useState('');
  const [alertSubscribed, setAlertSubscribed] = useState(false);
  const [alertSubmitting, setAlertSubmitting] = useState(false);
  const [alertError, setAlertError] = useState('');

  const mobileDialogRef = useRef<HTMLElement>(null);
  const desktopSearchInputRef = useRef<HTMLInputElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);
  const pinContainerRef = useRef<HTMLDivElement>(null);
  const categoriesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setPinDraft(pinCode);
  }, [pinCode]);

  useEffect(() => {
    setCategoriesOpen(false);
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    const dialog = mobileDialogRef.current;
    const focusable = () => Array.from(dialog?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    ) || []).filter((element) => element.getClientRects().length > 0);
    dialog?.querySelector<HTMLElement>('button[aria-label="Close menu"]')?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMobileOpen(false);
      } else if (event.key === 'Tab') {
        const controls = focusable();
        if (!controls.length) return;
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && (document.activeElement === first || !dialog?.contains(document.activeElement))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !dialog?.contains(document.activeElement))) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKey);
      previousFocus?.focus();
    };
  }, [mobileOpen]);

  // Press '/' or Cmd/Ctrl+K anywhere (outside inputs) to open Desktop Spotlight Search; Escape closes it
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && spotlightOpen) {
        e.preventDefault();
        setSpotlightOpen(false);
        return;
      }

      const isSlash = e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey;
      const isCmdK = e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey);
      if (!isSlash && !isCmdK) return;

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        isSlash &&
        (tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target?.isContentEditable)
      ) {
        return;
      }
      if (window.innerWidth >= 768) {
        e.preventDefault();
        setPinPopoverOpen(false);
        setSpotlightOpen(true);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [spotlightOpen]);

  useEffect(() => {
    if (spotlightOpen) {
      requestAnimationFrame(() => {
        desktopSearchInputRef.current?.focus();
      });
    }
  }, [spotlightOpen]);

  const liveMatches = useMemo(() => {
    const q = headerQuery.trim();
    if (!q) return [];
    return products
      .filter((p) => p.inStock !== false)
      .filter((p) => matchesProductQuery(p, q))
      .slice(0, 5);
  }, [headerQuery, products]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        mobileSearchRef.current &&
        !mobileSearchRef.current.contains(e.target as Node)
      ) {
        setMobileSearchFocused(false);
      }
      if (
        pinContainerRef.current &&
        !pinContainerRef.current.contains(e.target as Node)
      ) {
        setPinPopoverOpen(false);
      }
      if (
        categoriesRef.current &&
        !categoriesRef.current.contains(e.target as Node)
      ) {
        setCategoriesOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = headerQuery.trim();
    setSpotlightOpen(false);
    setMobileSearchFocused(false);
    setMobileOpen(false);
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  };

  const handleTrendingClick = (term: string) => {
    setHeaderQuery(term);
    setSpotlightOpen(false);
    setMobileSearchFocused(false);
    navigate(`/shop?q=${encodeURIComponent(term)}`);
  };

  const handleSelectProduct = (slug: string) => {
    setSpotlightOpen(false);
    setMobileSearchFocused(false);
    setHeaderQuery('');
    navigate(`/product/${slug}`);
  };

  const handlePinSave = (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    const res = updatePinCode(pinDraft);
    if (!res.ok) {
      setPinError(res.message);
      return;
    }
    setPinPopoverOpen(false);
    showToast(`PIN ${res.pinCode} saved · ${res.etaShort}`);
  };

  const handleLogoClick = () => {
    setMobileOpen(false);
    setMobileSearchFocused(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAlertSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlertError('');
    const trimmed = alertEmail.trim();
    if (!trimmed) return;

    const check = validateEmail(trimmed);
    if (!check.valid) {
      setAlertError(check.error || 'Please enter a valid email address.');
      return;
    }

    if (!supabase) {
      setAlertError('Subscription service unavailable right now. Please try again shortly.');
      return;
    }

    setAlertSubmitting(true);
    try {
      const { error: dbErr } = await supabase.from('inquiries').insert({
        inquiry_type: 'harvest_alert',
        name: trimmed,
        business_name: '',
        phone: '',
        state_name: 'India',
        message: `Weekly harvest alert signup: ${trimmed}`,
      });

      if (dbErr) {
        setAlertError('Could not save your signup right now. Please retry in a moment.');
        return;
      }

      setAlertSubscribed(true);
      setAlertEmail('');
        showToast('Your harvest update request was received');
    } catch {
      setAlertError('Network error while subscribing. Please try again.');
    } finally {
      setAlertSubmitting(false);
    }
  };

  const currentUrl = location.pathname + location.search;

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      {/* Utility Announcement Bar (Hidden on mobile to maximize above-the-fold space) */}
      <div className="hidden sm:block bg-forest text-paper text-[11px] sm:text-xs border-b border-forest-dark">
        <WmContainer className="py-2 flex items-center justify-between gap-4">
          <div className="flex items-center gap-x-3 lg:gap-x-5 min-w-0">
            <span className="inline-flex items-center gap-1.5 font-medium truncate">
              <Clock className="w-3.5 h-3.5 text-forest-soft shrink-0" aria-hidden="true" />
              <span className="truncate">{settings.announcementText}</span>
            </span>
            <span className="hidden lg:inline-flex items-center gap-1.5 text-forest-soft/90 shrink-0">
              <Truck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Free chilled delivery from ₹999 after discounts</span>
            </span>
          </div>

          <div className="flex items-center gap-3 lg:gap-4 text-forest-soft/90 shrink-0">
            <Link
              to="/orders"
              className="hidden md:inline hover:text-white transition-colors font-medium"
            >
              Track order
            </Link>
            <span className="hidden md:inline text-white/25" aria-hidden="true">|</span>
            <a
              href={BRAND_PROMISES.supportPhoneHref}
              className="hidden lg:inline-flex items-center gap-1.5 hover:text-white transition-colors font-medium"
            >
              <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Need help? {BRAND_PROMISES.supportPhoneDisplay}</span>
            </a>
            <span className="hidden lg:inline text-white/25" aria-hidden="true">|</span>
            <Link
              to="/contact"
              className="hover:text-white transition-colors font-medium"
            >
              Support
            </Link>
          </div>
        </WmContainer>
      </div>

      {/* 3-Tier Marketplace Sticky Header */}
      <header className="sticky top-0 z-30 bg-paper/95 backdrop-blur-sm text-ink border-b border-line">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[200] focus:bg-white focus:px-4 focus:py-3 focus:text-forest">Skip to main content</a>
        {/* MOBILE HEADER (< md): Clean Amazon/Flipkart App Pattern — No Duplicate Cart */}
        <div className="md:hidden">
          {/* Mobile Row 1: Logo | Deliver-to-PIN pill | Menu */}
          <div className="px-4 py-2 flex items-center justify-between gap-2">
            <Link
              to="/"
              onClick={handleLogoClick}
              className="inline-flex items-center shrink-0 transition-opacity duration-150 hover:opacity-85"
            >
              <BrandLockup variant="compact" />
            </Link>

            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => {
                  setPinPopoverOpen((v) => !v);
                  setMobileOpen(false);
                  setPinError('');
                }}
                className="inline-flex items-center gap-1 min-h-10 px-2.5 py-1.5 rounded-lg bg-surface border border-line text-[11px] font-semibold text-ink max-w-[175px] truncate cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-forest shrink-0" aria-hidden="true" />
                <span className="truncate tabular-nums">
                  {deliveryInfo?.ok
                    ? `${deliveryInfo.pinCode} · ${deliveryInfo.etaShort}`
                    : 'Set delivery PIN'}
                </span>
                <ChevronDown className="w-3 h-3 text-muted shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileOpen((v) => !v);
                  setPinPopoverOpen(false);
                }}
                className="inline-flex items-center justify-center w-10 h-10 text-ink border border-line rounded-lg bg-surface cursor-pointer shrink-0"
                aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={mobileOpen}
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Inline PIN Input Drawer */}
          {pinPopoverOpen && (
            <div className="border-t border-line bg-surface px-4 py-3">
              <form onSubmit={handlePinSave} className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  autoFocus
                  value={pinDraft}
                  onChange={(e) => {
                    setPinDraft(e.target.value.replace(/\D/g, ''));
                    if (pinError) setPinError('');
                  }}
                  placeholder="Enter 6-digit Indian PIN (e.g. 751024)"
                  aria-label="Enter 6-digit Indian PIN code"
                  className="flex-1 bg-paper border border-line rounded-lg px-3 py-2 text-xs text-ink tabular-nums focus:outline-none focus:border-forest"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold shrink-0 cursor-pointer"
                >
                  Apply
                </button>
              </form>
              {pinError && (
                <p className="mt-1.5 text-xs font-semibold text-terracotta">{pinError}</p>
              )}
            </div>
          )}

          {/* Mobile Row 2: Always-Visible Marketplace Search Bar */}
          <div ref={mobileSearchRef} className="px-4 pb-2.5 relative">
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-stretch rounded-lg border border-line bg-surface focus-within:border-forest overflow-hidden"
              role="search"
            >
              <div className="relative flex-1 flex items-center">
                <Search
                  className="w-4 h-4 text-muted absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={headerQuery}
                  onFocus={() => setMobileSearchFocused(true)}
                  onChange={(e) => {
                    setHeaderQuery(e.target.value);
                    setMobileSearchFocused(true);
                  }}
                  placeholder="Search broccoli, sunflower, methi..."
                  aria-label="Search micro-greens"
                  className="w-full bg-transparent pl-9 pr-2.5 py-2 text-xs text-ink placeholder:text-muted/70 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                aria-label="Search"
                className="min-h-10 min-w-10 px-3.5 bg-forest text-white text-xs font-semibold shrink-0 cursor-pointer"
              >
                Go
              </button>
            </form>

            {mobileSearchFocused && (
              <div className="absolute left-4 right-4 mt-1.5 bg-surface border border-line rounded-xl shadow-[0_14px_34px_rgba(26,31,28,0.16)] overflow-hidden z-40">
                {headerQuery.trim().length === 0 ? (
                  <div className="p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted flex items-center gap-1.5 mb-2">
                      <TrendingUp className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                      <span>Trending Searches</span>
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {TRENDING_SEARCHES.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => handleTrendingClick(term)}
                          className="px-2.5 py-1 rounded-full bg-paper border border-line text-xs font-semibold text-ink"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : liveMatches.length > 0 ? (
                  <ul className="divide-y divide-line">
                    {liveMatches.map((p) => (
                      <li key={p.id}>
                        <button
                          type="button"
                          onClick={() => handleSelectProduct(p.slug)}
                          className="w-full flex items-center gap-3 p-2.5 text-left hover:bg-paper"
                        >
                          <img
                            src={p.image}
                            alt={p.name}
                            className="w-10 h-10 rounded object-cover border border-line shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-ink truncate">
                              {p.name}
                            </p>
                            <p className="text-[11px] text-muted truncate">{p.flavour}</p>
                          </div>
                          <span className="text-xs font-semibold text-forest tabular-nums shrink-0">
                            {formatINR(p.prices['100g'])}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="p-3 text-xs text-muted text-center">
                    No varieties matched &ldquo;{headerQuery.trim()}&rdquo;.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* DESKTOP HEADER ROW 1: Logo · Search · Deliver-to · Account actions */}
        <WmContainer className="hidden md:flex py-3 items-center gap-3 lg:gap-5">
          <Link
            to="/"
            onClick={handleLogoClick}
            className="inline-flex items-center shrink-0 transition-opacity duration-150 hover:opacity-85"
          >
            <BrandLockup />
          </Link>

          {/* Marketplace search bar */}
          <form
            onSubmit={handleSearchSubmit}
            role="search"
            className="flex-1 min-w-0 flex items-stretch h-11 rounded-full border border-line bg-surface focus-within:border-forest overflow-hidden shadow-[0_1px_2px_rgba(26,31,28,0.03)]"
          >
            <div className="relative flex-1 flex items-center">
              <Search
                className="w-4 h-4 text-muted absolute left-4 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={headerQuery}
                onChange={(e) => setHeaderQuery(e.target.value)}
                placeholder="Search “Broccoli”, “Methi”, “Wheatgrass”…"
                aria-label="Search micro-greens"
                className="w-full bg-transparent pl-10 pr-2 py-2 text-sm text-ink placeholder:text-muted/70 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              aria-label="Search"
              className="inline-flex items-center justify-center gap-1.5 px-4 lg:px-5 bg-forest hover:bg-forest-dark text-white text-xs font-semibold shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span className="hidden lg:inline">Search</span>
            </button>
          </form>

          {/* Deliver-to PIN */}
          <div ref={pinContainerRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setPinPopoverOpen((v) => !v);
                setPinError('');
                setCategoriesOpen(false);
              }}
              aria-expanded={pinPopoverOpen}
              aria-label="Change delivery PIN code"
              className="inline-flex items-center gap-2 h-11 px-3 lg:px-4 rounded-full border border-forest/35 bg-forest-soft/60 hover:bg-forest-soft text-forest transition-colors text-left cursor-pointer"
            >
              <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="inline-flex flex-col leading-none">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-forest/70">
                  Deliver to
                </span>
                <span className="mt-1 text-xs font-bold text-forest tabular-nums">
                  {deliveryInfo?.ok ? deliveryInfo.pinCode : 'Set PIN'}
                </span>
              </span>
              <ChevronDown className="w-3.5 h-3.5 shrink-0 text-forest/70" aria-hidden="true" />
            </button>

            {pinPopoverOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-surface border border-line rounded-2xl shadow-[0_14px_34px_rgba(26,31,28,0.14)] p-4 z-50">
                <p className="text-xs font-semibold text-ink mb-1">
                  Choose your delivery PIN code
                </p>
                <p className="text-[11px] text-muted mb-3">
                  Save your PIN for checkout and see regional estimates. Confirm courier coverage with the farm.
                </p>
                <form onSubmit={handlePinSave} className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    autoFocus
                    value={pinDraft}
                    onChange={(e) => {
                      setPinDraft(e.target.value.replace(/\D/g, ''));
                      if (pinError) setPinError('');
                    }}
                    placeholder="6-digit PIN (e.g. 751024)"
                    aria-label="Enter 6-digit Indian PIN code"
                    className="flex-1 min-w-0 bg-paper border border-line rounded-lg px-3 py-2 text-xs text-ink tabular-nums focus:outline-none focus:border-forest"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-lg bg-forest hover:bg-forest-dark text-white text-xs font-semibold cursor-pointer shrink-0"
                  >
                    Apply
                  </button>
                </form>
                {pinError && (
                  <p className="mt-2 text-[11px] font-semibold text-terracotta">
                    {pinError}
                  </p>
                )}
                {deliveryInfo?.ok && !pinError && pinDraft === deliveryInfo.pinCode && (
                  <p className="mt-2.5 text-[11px] text-forest font-medium flex items-start gap-1.5">
                    <Truck className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{deliveryInfo.message}</span>
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Right: Saved · Orders · Bag · Account */}
          <div className="flex items-center gap-3 lg:gap-5 shrink-0">
            <Link
              to="/shop?saved=1"
              aria-label={`Saved varieties (${wishlist.length})`}
              title={`Saved (${wishlist.length})`}
              className="inline-flex min-h-10 min-w-10 justify-center flex-col items-center gap-0.5 text-[10px] font-semibold text-ink hover:text-forest transition-colors"
            >
              <span className="relative inline-flex">
                <Heart
                  className={`w-5 h-5 ${
                    wishlist.length > 0 ? 'text-terracotta fill-terracotta' : 'text-ink'
                  }`}
                  aria-hidden="true"
                />
                {wishlist.length > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-terracotta text-white text-[9px] font-bold inline-flex items-center justify-center tabular-nums">
                    {wishlist.length > 99 ? '99+' : wishlist.length}
                  </span>
                )}
              </span>
              <span>Saved</span>
            </Link>

            <Link
              to="/orders"
              aria-label="My orders and tracking"
              aria-current={location.pathname === '/orders' ? 'page' : undefined}
              className={`inline-flex min-h-10 min-w-10 justify-center flex-col items-center gap-0.5 text-[10px] font-semibold transition-colors ${
                location.pathname === '/orders' ? 'text-forest' : 'text-ink hover:text-forest'
              }`}
            >
              <Package className="w-5 h-5" aria-hidden="true" />
              <span>Orders</span>
            </Link>

            <button
              type="button"
              onClick={openDrawer}
              key={`cart-btn-${lastAddedAt}`}
              className={`inline-flex min-h-10 min-w-10 justify-center flex-col items-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer active:scale-[0.98] ${
                totalCount > 0 ? 'text-forest' : 'text-ink hover:text-forest'
              } ${lastAddedAt > 0 ? 'ug-badge-pop' : ''}`}
              aria-label={`Open harvest bag with ${totalCount} ${totalCount === 1 ? 'item' : 'items'}`}
            >
              <span className="relative inline-flex">
                <ShoppingBag active={totalCount > 0} className="w-5 h-5" aria-hidden="true" />
                {totalCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-terracotta text-white text-[9px] font-bold inline-flex items-center justify-center tabular-nums">
                    {totalCount > 99 ? '99+' : totalCount}
                  </span>
                )}
              </span>
              <span>Bag</span>
            </button>

            {user ? (
              <div className="flex items-center gap-2 lg:gap-3">
                {isStaffRole(user.role) && (
                  <Link
                    to="/admin"
                    title={`Admin (${ROLE_META[user.role].shortLabel})`}
                    className="inline-flex min-h-10 min-w-10 justify-center flex-col items-center gap-0.5 text-[10px] font-semibold text-haldi hover:text-haldi/80 transition-colors"
                  >
                    <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                    <span>Admin</span>
                  </Link>
                )}
                <div className="relative inline-flex min-h-10 min-w-10 justify-center flex-col items-center gap-0.5 text-[10px] font-semibold text-ink">
                  <span className="relative inline-flex">
                    <User className="w-5 h-5 text-forest" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={logout}
                      title="Sign out"
                      aria-label="Sign out"
                      className="absolute -top-2 -right-5 size-10 flex items-start justify-end text-muted hover:text-terracotta cursor-pointer"
                    >
                      <LogOut className="size-5 p-0.5 bg-surface rounded-full border border-line" />
                    </button>
                  </span>
                  <span className="max-w-[76px] truncate">{user.businessName}</span>
                </div>
              </div>
            ) : (
              <Link
                to="/login"
                state={{ from: location }}
                className="inline-flex min-h-10 min-w-10 justify-center flex-col items-center gap-0.5 text-[10px] font-semibold text-ink hover:text-forest transition-colors"
              >
                <LogIn className="w-5 h-5" aria-hidden="true" />
                <span>Sign in</span>
              </Link>
            )}
          </div>
        </WmContainer>

        {/* DESKTOP HEADER ROW 2: Category & content navigation */}
        <div className="hidden md:block border-t border-line bg-surface/70">
          <WmContainer className="flex flex-nowrap items-center gap-0.5 lg:gap-1 py-1.5">
            <div ref={categoriesRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => {
                  setCategoriesOpen((v) => !v);
                  setPinPopoverOpen(false);
                }}
                aria-expanded={categoriesOpen}
                aria-label="Shop by categories"
                className={`inline-flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  categoriesOpen
                    ? 'bg-forest-soft text-forest'
                    : 'text-ink hover:bg-paper hover:text-forest'
                }`}
              >
                <span>Shop By Categories</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    categoriesOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {categoriesOpen && (
                <div className="absolute left-0 top-full mt-2 w-[560px] max-w-[calc(100vw-2rem)] bg-surface border border-line rounded-2xl shadow-[0_18px_44px_rgba(26,31,28,0.16)] p-2 z-50">
                  <div className="grid grid-cols-2 gap-1">
                    {CATEGORY_MENU.map((item) => (
                      <Link
                        key={item.label}
                        to={item.to}
                        onClick={() => setCategoriesOpen(false)}
                        className="group flex items-start gap-2.5 p-2.5 rounded-xl hover:bg-paper transition-colors"
                      >
                        <img
                          src={item.icon}
                          alt=""
                          className="w-12 h-12 object-contain shrink-0"
                          aria-hidden="true"
                        />
                        <span className="min-w-0">
                          <span className="block text-xs font-semibold text-ink group-hover:text-forest transition-colors">
                            {item.label}
                          </span>
                          <span className="block text-[11px] text-muted mt-0.5 truncate">
                            {item.detail}
                          </span>
                        </span>
                      </Link>
                    ))}
                  </div>
                  <div className="mt-1 border-t border-line pt-2 pb-1 px-2.5 flex items-center justify-between gap-3">
                    <span className="text-[11px] text-muted">
                      Need help choosing? We reply within 2 hours.
                    </span>
                    <Link
                      to="/shop"
                      state={{ resetShopFilters: true }}
                      onClick={() => setCategoriesOpen(false)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-forest hover:text-forest-dark shrink-0"
                    >
                      <span>Shop all</span>
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <Link
              to="/#starter-boxes"
              className="inline-flex items-center px-2.5 lg:px-3 py-1.5 rounded-lg text-xs font-semibold text-ink hover:bg-paper hover:text-forest whitespace-nowrap transition-colors"
            >
              Starter Boxes
            </Link>

            <Link
              to="/gyms-and-kitchens"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                location.pathname === '/gyms-and-kitchens'
                  ? 'bg-forest-dark text-white'
                  : 'bg-forest text-white hover:bg-forest-dark shadow-[0_2px_8px_rgba(27,67,50,0.18)]'
              }`}
            >
              <Leaf className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Weekly Harvest Club</span>
            </Link>

            <Link
              to="/shop?pack=100g"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-terracotta/55 bg-surface text-xs font-bold text-terracotta hover:bg-terracotta hover:text-white whitespace-nowrap transition-colors"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-terracotta" aria-hidden="true" />
              <span>New Trial Packs</span>
            </Link>

            <span className="w-px h-4 bg-line mx-1 shrink-0" aria-hidden="true" />

            {SECONDARY_NAV_LINKS.slice(2).map((item, idx) => {
              const isActive = location.pathname === item.to;
              const visibility =
                idx >= 2
                  ? 'hidden xl:inline-flex'
                  : idx === 1
                    ? 'hidden lg:inline-flex'
                    : 'inline-flex';
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={isActive ? 'page' : undefined}
                  className={`${visibility} items-center px-2.5 lg:px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-forest-soft text-forest'
                      : 'text-ink hover:bg-paper hover:text-forest'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </WmContainer>
        </div>

        {/* Left-side mobile navigation drawer */}
        {mobileOpen && createPortal(
          <div className="ug-mobile-drawer fixed inset-0 z-50 md:hidden">
            <button
              type="button"
              className="ug-mobile-drawer__backdrop absolute inset-0 bg-ink/45"
              aria-label="Close navigation menu"
              onClick={() => setMobileOpen(false)}
            />
            <aside
              ref={mobileDialogRef}
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation"
              className="ug-mobile-drawer__panel absolute inset-y-0 left-0 flex w-[min(86vw,340px)] flex-col border-r border-line bg-surface shadow-2xl"
            >
              <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
                <Link
                  to="/"
                  onClick={() => setMobileOpen(false)}
                      className="inline-flex items-center"
                >
                  <BrandLockup />
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-paper text-ink"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Mobile">
                <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-muted">
                  Browse
                </p>
                <div className="flex flex-col gap-1">
                  {MOBILE_NAV_LINKS.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={`rounded-lg px-3 py-3 text-sm font-semibold transition-colors ${
                        currentUrl === item.to
                          ? 'bg-forest-soft text-forest'
                          : 'text-ink hover:bg-paper'
                      }`}
                    >
                      {item.label}
                    </Link>
                  ))}

                  {isStaffRole(user?.role) && (
                    <NavLink
                      to="/admin"
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex items-center gap-2 rounded-lg px-3 py-3 text-sm font-semibold text-haldi hover:bg-haldi-soft"
                    >
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      <span>Admin Dashboard ({ROLE_META[user.role].shortLabel})</span>
                    </NavLink>
                  )}
                </div>

                <div className="mt-4 border-t border-line pt-3">
                  {user ? (
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setMobileOpen(false);
                      }}
                      className="inline-flex items-center gap-2 rounded-lg px-3 py-3 text-sm font-semibold text-terracotta"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      <span>Sign out ({user.businessName})</span>
                    </button>
                  ) : (
                    <Link
                      to="/login"
                      state={{ from: location }}
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex items-center gap-2 rounded-lg px-3 py-3 text-sm font-semibold text-forest"
                    >
                      <LogIn className="h-4 w-4" aria-hidden="true" />
                      <span>Sign in / Account</span>
                    </Link>
                  )}
                </div>
              </nav>
            </aside>
          </div>,
          document.body
        )}
      </header>

      {/* Desktop Spotlight Search Modal (Triggered by Search pill, '/' or Cmd/Ctrl+K) */}
      {spotlightOpen && (
        <div
          className="hidden md:flex fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs items-start justify-center pt-20 lg:pt-24 px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Search Utkal Microgreens"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSpotlightOpen(false);
          }}
        >
          <div className="w-full max-w-xl bg-surface border border-line rounded-2xl shadow-[0_24px_64px_rgba(26,31,28,0.22)] overflow-hidden">
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center gap-3 px-4 py-3.5 border-b border-line bg-paper/60"
              role="search"
            >
              <Search className="w-5 h-5 text-forest shrink-0" aria-hidden="true" />
              <input
                ref={desktopSearchInputRef}
                type="text"
                inputMode="search"
                value={headerQuery}
                onChange={(e) => setHeaderQuery(e.target.value)}
                placeholder="Search broccoli, mooli, methi, rai, smoothies..."
                aria-label="Search micro-greens"
                className="flex-1 min-w-0 bg-transparent text-base text-ink placeholder:text-muted/75 focus:outline-none"
              />
              {headerQuery && (
                <button
                  type="button"
                  onClick={() => setHeaderQuery('')}
                  aria-label="Clear search"
                  className="text-muted hover:text-ink size-10 grid place-items-center rounded-full cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setSpotlightOpen(false)}
                aria-label="Close search"
                className="px-2 py-1 rounded-md border border-line bg-surface text-[11px] font-mono font-semibold text-muted hover:text-ink cursor-pointer shrink-0"
              >
                ESC
              </button>
            </form>

            <div className="max-h-[60vh] overflow-y-auto">
              {headerQuery.trim().length === 0 ? (
                <div className="p-5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted flex items-center gap-1.5 mb-3">
                    <TrendingUp className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                    <span>Popular Harvests</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {TRENDING_SEARCHES.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => handleTrendingClick(term)}
                        className="px-3.5 py-1.5 rounded-full bg-paper border border-line hover:border-forest text-xs font-semibold text-ink hover:text-forest transition-colors cursor-pointer"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                  <p className="mt-4 pt-3.5 border-t border-line text-[11px] text-muted">
                    Tip: Try Indian kitchen names like <span className="font-semibold text-ink">mooli</span>,{' '}
                    <span className="font-semibold text-ink">methi</span>, or{' '}
                    <span className="font-semibold text-ink">rai</span>.
                  </p>
                </div>
              ) : liveMatches.length > 0 ? (
                <>
                  <ul className="divide-y divide-line">
                    {liveMatches.map((p) => (
                      <li key={p.id}>
                        <button
                          type="button"
                          onClick={() => handleSelectProduct(p.slug)}
                          className="w-full flex items-center gap-3.5 px-4 py-3 text-left hover:bg-paper transition-colors cursor-pointer"
                        >
                          <img
                            src={p.image}
                            alt={p.name}
                            className="w-12 h-12 rounded-lg object-cover border border-line shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-ink truncate">
                              {p.name}
                            </p>
                            <p className="text-xs text-muted truncate">
                              {p.flavour} · {p.harvestDays}
                            </p>
                          </div>
                          <span className="text-xs font-bold text-forest tabular-nums shrink-0">
                            From {formatINR(p.prices['100g'])}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={handleSearchSubmit}
                    className="w-full py-3 px-4 bg-stone/70 hover:bg-stone text-xs font-semibold text-forest flex items-center justify-center gap-1.5 border-t border-line transition-colors cursor-pointer"
                  >
                    <span>View all results for &ldquo;{headerQuery.trim()}&rdquo;</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </>
              ) : (
                <div className="p-6 text-center text-xs text-muted">
                  No micro-greens matched &ldquo;{headerQuery.trim()}&rdquo;.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <main id="main-content" tabIndex={-1} className="flex-1">
        <Outlet />
      </main>

      {/* High-Trust E-Commerce Footer */}
      <footer className="border-t border-line bg-stone text-ink pb-20 md:pb-0">
        <WmContainer className="py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 text-sm">
          {/* Brand & Origin */}
          <div className="lg:col-span-4">
            <Link
              to="/"
              onClick={handleLogoClick}
              className="inline-flex mb-4"
            >
              <BrandLockup variant="seal" />
            </Link>
            <p className="text-muted leading-relaxed max-w-xs">
              Cut-to-order indoor micro-greens grown in Odisha and dispatched chilled
              for homes, gyms, cafés, and commercial kitchens across India.
            </p>
            <ul className="mt-5 space-y-2 text-xs text-muted">
              <li className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-forest shrink-0" aria-hidden="true" />
                <span>Bhubaneswar, Odisha · Pan-India Cold Dispatch</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-forest shrink-0" aria-hidden="true" />
                <span>orders@utkalgreens.in</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-forest shrink-0" aria-hidden="true" />
                <span>{BRAND_PROMISES.supportHours}</span>
              </li>
            </ul>
          </div>

          {/* Storefront Links */}
          <div className="lg:col-span-2">
            <p className="font-semibold text-ink mb-3.5">Storefront</p>
            <ul className="space-y-2.5 text-muted">
              {MOBILE_NAV_LINKS.slice(0, 6).map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="hover:text-forest transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
              {isStaffRole(user?.role) && (
                <li>
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1.5 text-haldi font-bold hover:underline underline-offset-4"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Admin Dashboard ({ROLE_META[user.role].shortLabel})</span>
                  </Link>
                </li>
              )}
            </ul>
          </div>

          {/* Freshness & Cold Chain */}
          <div className="lg:col-span-3">
            <p className="font-semibold text-ink mb-3.5">Cold-Chain &amp; Fulfillment</p>
            <ul className="space-y-2.5 text-muted">
              <li className="flex items-center gap-2">
                <ThermometerSnowflake className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
                <span>Packed dry at 2°C – 4°C</span>
              </li>
              <li className="flex items-center gap-2">
                <Weight className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
                <span>100 g, 500 g, and 1 kg packs</span>
              </li>
              <li className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
                <span>India-only chilled delivery (INR)</span>
              </li>
              <li className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
                <Link to="/policies#replacement" className="hover:text-forest transition-colors">
                  6-hour freshness replacement policy
                </Link>
              </li>
            </ul>
            <p className="font-semibold text-ink mt-5 mb-2.5 text-xs uppercase tracking-wider">
              Policies
            </p>
            <ul className="flex flex-wrap gap-x-3.5 gap-y-1.5 text-xs text-muted">
              <li>
                <Link to="/policies#shipping" className="hover:text-forest transition-colors">
                  Shipping
                </Link>
              </li>
              <li>
                <Link to="/policies#replacement" className="hover:text-forest transition-colors">
                  Replacement
                </Link>
              </li>
              <li>
                <Link to="/policies#privacy" className="hover:text-forest transition-colors">
                  Privacy
                </Link>
              </li>
              <li>
                <Link to="/policies#terms" className="hover:text-forest transition-colors">
                  Purchase Terms
                </Link>
              </li>
            </ul>
          </div>

          {/* Harvest Dispatch Alerts */}
          <div className="lg:col-span-3">
            <p className="font-semibold text-ink mb-2">Harvest Dispatch Alerts</p>
            <p className="text-xs text-muted leading-relaxed mb-3.5">
              Get weekly harvest slots, new microgreen drops, and B2B bulk rate sheets.
            </p>
            {alertSubscribed ? (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-forest-soft border border-forest/20 text-forest text-xs font-semibold">
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Request received. Our team will follow up about harvest updates.</span>
              </div>
            ) : (
              <form onSubmit={handleAlertSubmit} className="flex flex-col gap-2">
                <input
                  type="email"
                  required
                  value={alertEmail}
                  onChange={(e) => {
                    setAlertEmail(e.target.value);
                    if (alertError) setAlertError('');
                  }}
                  placeholder="you@kitchen.in"
                  aria-label="Email for harvest alerts"
                  className="w-full bg-surface border border-line rounded-lg px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:border-forest"
                />
                {alertError && (
                  <p role="alert" className="text-xs font-semibold text-terracotta">
                    {alertError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={alertSubmitting}
                  className="inline-flex items-center justify-center gap-1.5 bg-forest hover:bg-forest-dark disabled:opacity-60 text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
                >
                  <span>{alertSubmitting ? 'Saving…' : 'Notify me'}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </form>
            )}
          </div>
        </WmContainer>

        {/* Bottom Payment & Trust Strip */}
        <div className="border-t border-line bg-paper/70">
          <WmContainer className="py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1">
              <p>© {new Date().getFullYear()} {BRAND_PROMISES.brandName}. Grown in Odisha, India.</p>
              <span className="inline-flex items-center gap-1 text-forest font-medium">
                <Leaf className="w-3.5 h-3.5" aria-hidden="true" />
                <span>100% Pesticide-Free</span>
              </span>
            </div>
            <PaymentBadges compact caption="Pay on delivery via" />
          </WmContainer>
        </div>
      </footer>

      {(drawerOpen || cartLoaded) && <Suspense fallback={null}><CartDrawer /></Suspense>}
      <FloatingCartBar />
      <LiveOrderAlertBanner />
      <ScrollToTopButton />

      {/* Native 5-Tab Mobile Bottom Navigation Bar (Amazon / Blinkit Filled Active States) */}
      {!hideMobileBottomNav && (
        <nav
          aria-label="Mobile quick navigation"
          className="md:hidden fixed inset-x-0 bottom-0 z-40 bg-surface/95 backdrop-blur-sm border-t border-line pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_20px_rgba(26,31,28,0.08)]"
        >
          <div className="grid grid-cols-5 h-16">
            {(() => {
              const isHome = location.pathname === '/';
              const isSaved = location.search.includes('saved=1');
              const isShop = location.pathname === '/shop' && !isSaved;
              const isAccount =
                location.pathname === '/login' ||
                location.pathname === '/admin' ||
                location.pathname === '/orders';

              return (
                <>
                  <Link
                    to="/"
                    aria-current={isHome ? 'page' : undefined}
                    className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors active:scale-95 ${
                      isHome ? 'text-forest' : 'text-muted'
                    }`}
                  >
                    {isHome && (
                      <span
                        className="absolute top-0 w-8 h-0.5 rounded-full bg-forest"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`px-2.5 py-0.5 rounded-full transition-colors ${
                        isHome ? 'bg-forest-soft' : ''
                      }`}
                    >
                      <Home
                        className={`w-5 h-5 ${isHome ? 'fill-forest/18' : ''}`}
                        aria-hidden="true"
                      />
                    </span>
                    <span>Home</span>
                  </Link>

                  <Link
                    to="/shop"
                    aria-current={isShop ? 'page' : undefined}
                    className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors active:scale-95 ${
                      isShop ? 'text-forest' : 'text-muted'
                    }`}
                  >
                    {isShop && (
                      <span
                        className="absolute top-0 w-8 h-0.5 rounded-full bg-forest"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`px-2.5 py-0.5 rounded-full transition-colors ${
                        isShop ? 'bg-forest-soft' : ''
                      }`}
                    >
                      <Store
                        className={`w-5 h-5 ${isShop ? 'fill-forest/18' : ''}`}
                        aria-hidden="true"
                      />
                    </span>
                    <span>Shop</span>
                  </Link>

                  <Link
                    to="/shop?saved=1"
                    aria-current={isSaved ? 'page' : undefined}
                    className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors active:scale-95 ${
                      isSaved ? 'text-forest' : 'text-muted'
                    }`}
                  >
                    {isSaved && (
                      <span
                        className="absolute top-0 w-8 h-0.5 rounded-full bg-forest"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`relative px-2.5 py-0.5 rounded-full transition-colors ${
                        isSaved ? 'bg-forest-soft' : ''
                      }`}
                    >
                      <Heart
                        className={`w-5 h-5 ${
                          isSaved
                            ? 'fill-terracotta text-terracotta'
                            : wishlist.length > 0
                              ? 'text-terracotta'
                              : ''
                        }`}
                        aria-hidden="true"
                      />
                      {wishlist.length > 0 && (
                        <span className="absolute -top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-terracotta text-white text-[10px] font-bold inline-flex items-center justify-center tabular-nums">
                          {wishlist.length}
                        </span>
                      )}
                    </span>
                    <span>Saved</span>
                  </Link>

                  <button
                    type="button"
                    onClick={openDrawer}
                    aria-label={`Open harvest bag with ${totalCount} ${totalCount === 1 ? 'item' : 'items'}`}
                    className="relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-muted hover:text-forest transition-colors cursor-pointer active:scale-95"
                  >
                    <span className="relative px-2.5 py-0.5 rounded-full">
                      <ShoppingBag active={totalCount > 0}
                        className={`w-5 h-5 ${
                          totalCount > 0 ? 'text-forest' : ''
                        }`}
                        aria-hidden="true"
                      />
                      {totalCount > 0 && (
                        <span className="absolute -top-0.5 right-0 min-w-[18px] h-4 px-1 rounded-full bg-terracotta text-white text-[10px] font-bold inline-flex items-center justify-center tabular-nums">
                          {totalCount}
                        </span>
                      )}
                    </span>
                    <span className={totalCount > 0 ? 'text-forest' : ''}>Bag</span>
                  </button>

                  <Link
                    to={isStaffRole(user?.role) ? '/admin' : user ? '/orders' : '/login'}
                    state={!user ? { from: location } : undefined}
                    aria-current={isAccount ? 'page' : undefined}
                    className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors active:scale-95 ${
                      isAccount ? 'text-forest' : 'text-muted'
                    }`}
                  >
                    {isAccount && (
                      <span
                        className="absolute top-0 w-8 h-0.5 rounded-full bg-forest"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`px-2.5 py-0.5 rounded-full transition-colors ${
                        isAccount ? 'bg-forest-soft' : ''
                      }`}
                    >
                      {isStaffRole(user?.role) ? (
                        <ShieldCheck
                          className={`w-5 h-5 text-haldi ${
                            isAccount ? 'fill-haldi/18' : ''
                          }`}
                          aria-hidden="true"
                        />
                      ) : user ? (
                        <Package
                          className={`w-5 h-5 ${isAccount ? 'fill-forest/18' : ''}`}
                          aria-hidden="true"
                        />
                      ) : (
                        <LogIn
                          className={`w-5 h-5 ${isAccount ? 'fill-forest/18' : ''}`}
                          aria-hidden="true"
                        />
                      )}
                    </span>
                    <span>
                      {isStaffRole(user?.role)
                        ? 'Admin'
                        : user
                          ? 'Orders'
                          : 'Sign in'}
                    </span>
                  </Link>
                </>
              );
            })()}
          </div>
        </nav>
      )}
    </div>
  );
}
