import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Clock,
  Heart,
  Home,
  Leaf,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Package,
  Phone,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  ThermometerSnowflake,
  TrendingUp,
  Truck,
  User,
  X,
} from 'lucide-react';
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
import { CartDrawer } from './CartDrawer';
import { FloatingCartBar } from './FloatingCartBar';
import { LiveOrderAlertBanner } from './admin/LiveOrderAlertBanner';
import { ScrollToTopButton } from './ScrollToTopButton';
import { PaymentBadges } from './icons/PaymentBadges';
import { WmContainer } from './ui/WatermelonContainer';
import utkalLogo from '../assets/utkal-logo.jpg';

const PRIMARY_NAV_LINKS: Array<{ to: string; label: string; badge?: string }> = [
  { to: '/shop', label: 'Shop' },
  { to: '/gyms-and-kitchens', label: 'Bulk B2B', badge: '-22%' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/about', label: 'About' },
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

export function Layout() {
  const { totalCount, openDrawer, lastAddedAt } = useCart();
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
  const [pinPopoverOpen, setPinPopoverOpen] = useState(false);
  const [pinDraft, setPinDraft] = useState(pinCode);
  const [pinError, setPinError] = useState('');
  const [alertEmail, setAlertEmail] = useState('');
  const [alertSubscribed, setAlertSubscribed] = useState(false);
  const [alertSubmitting, setAlertSubmitting] = useState(false);
  const [alertError, setAlertError] = useState('');

  const desktopSearchInputRef = useRef<HTMLInputElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);
  const pinContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setPinDraft(pinCode);
  }, [pinCode]);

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
    showToast(`Delivering to ${res.pinCode} · ${res.etaShort}`);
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
      showToast('Subscribed to weekly Utkal Microgreens harvest alerts');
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
      <div className="hidden sm:block bg-forest text-paper text-xs border-b border-forest-dark">
        <WmContainer className="py-1.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-x-5 min-w-0">
            <span className="inline-flex items-center gap-1.5 font-medium truncate">
              <Clock className="w-3.5 h-3.5 text-forest-soft shrink-0" aria-hidden="true" />
              <span className="truncate">{settings.announcementText}</span>
            </span>
            <span className="hidden md:inline-flex items-center gap-1.5 text-forest-soft/90 shrink-0">
              <Truck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Free chilled delivery over ₹999</span>
            </span>
          </div>

          <div className="flex items-center gap-4 text-forest-soft/90 shrink-0">
            <span className="hidden lg:inline">0% GST · Fresh Produce</span>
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

      {/* 2-Tier Marketplace Sticky Header */}
      <header className="sticky top-0 z-30 bg-paper/95 backdrop-blur-sm text-ink border-b border-line">
        {/* MOBILE HEADER (< md): Clean Amazon/Flipkart App Pattern — No Duplicate Cart */}
        <div className="md:hidden">
          {/* Mobile Row 1: Logo | Deliver-to-PIN pill | Menu */}
          <div className="px-4 py-2 flex items-center justify-between gap-2">
            <Link
              to="/"
              onClick={handleLogoClick}
              aria-label="Utkal Greens — Go to home"
              className="inline-flex items-center shrink-0"
            >
              <img
                src={utkalLogo}
                alt="Utkal Microgreens"
                className="h-10 w-auto object-contain block mix-blend-multiply"
              />
            </Link>

            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => {
                  setPinPopoverOpen((v) => !v);
                  setMobileOpen(false);
                  setPinError('');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface border border-line text-[11px] font-semibold text-ink max-w-[175px] truncate cursor-pointer"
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
                className="px-3.5 bg-forest text-white text-xs font-semibold shrink-0 cursor-pointer"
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

        {/* DESKTOP & TABLET HEADER (>= md): Gen-Z D2C Single-Row Floating Pill Header */}
        <WmContainer className="hidden md:flex py-2.5 items-center justify-between gap-2 lg:gap-4">
          {/* Left: Official Logo + Compact PIN Chip */}
          <div className="flex items-center gap-2 lg:gap-3 shrink-0">
            <Link
              to="/"
              onClick={handleLogoClick}
              aria-label="Utkal Greens — Go to home"
              className="inline-flex items-center shrink-0 transition-opacity duration-150 hover:opacity-85"
            >
              <img
                src={utkalLogo}
                alt="Utkal Microgreens"
                className="h-11 lg:h-12 w-auto object-contain block mix-blend-multiply"
              />
            </Link>

            <div ref={pinContainerRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setPinPopoverOpen((v) => !v);
                  setPinError('');
                }}
                aria-expanded={pinPopoverOpen}
                aria-label="Change delivery PIN code"
                className="inline-flex items-center gap-1.5 h-9 px-2.5 lg:px-3 rounded-full bg-surface border border-line hover:border-forest transition-colors text-left cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-forest shrink-0" aria-hidden="true" />
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink tabular-nums whitespace-nowrap">
                  {deliveryInfo?.ok ? (
                    <>
                      <span>{deliveryInfo.pinCode}</span>
                      <span className="hidden lg:inline text-muted font-medium">
                        · {deliveryInfo.etaShort}
                      </span>
                    </>
                  ) : (
                    <span>Set PIN</span>
                  )}
                </span>
                <ChevronDown className="w-3 h-3 text-muted shrink-0" aria-hidden="true" />
              </button>

              {pinPopoverOpen && (
                <div className="absolute left-0 mt-2 w-72 bg-surface border border-line rounded-2xl shadow-[0_14px_34px_rgba(26,31,28,0.14)] p-4 z-40">
                  <p className="text-xs font-semibold text-ink mb-1">
                    Choose your delivery PIN code
                  </p>
                  <p className="text-[11px] text-muted mb-3">
                    See exact chilled delivery speed across all product pages and auto-fill
                    Checkout.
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
                  {deliveryInfo?.ok && !pinError && (
                    <p className="mt-2.5 text-[11px] text-forest font-medium flex items-start gap-1.5">
                      <Truck className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{deliveryInfo.message}</span>
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Center: Floating Tactile Gen-Z Nav Pill */}
          <nav
            aria-label="Primary navigation"
            className="inline-flex items-center gap-0.5 lg:gap-1 p-1 rounded-full bg-surface border border-line shadow-[0_2px_10px_rgba(26,31,28,0.04)]"
          >
            {PRIMARY_NAV_LINKS.map((item) => {
              const isActive =
                item.to === '/shop'
                  ? location.pathname === '/shop' ||
                    location.pathname.startsWith('/product/')
                  : location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 px-2.5 lg:px-3.5 xl:px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-forest text-white shadow-[0_2px_8px_rgba(27,67,50,0.22)]'
                      : 'text-ink/85 hover:text-forest hover:bg-paper'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badge && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none tabular-nums ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-haldi-soft text-haldi'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right: Spotlight Search + Saved + Orders + Staff Admin + Account + Bag */}
          <div className="flex items-center gap-1 lg:gap-1.5 xl:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setPinPopoverOpen(false);
                setSpotlightOpen(true);
              }}
              aria-label="Search micro-greens (press /)"
              title="Search micro-greens (/)"
              className="inline-flex items-center gap-2 h-9 px-2.5 xl:px-3 rounded-full bg-surface border border-line hover:border-forest text-xs font-semibold text-muted hover:text-ink transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-forest shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline">Search</span>
              <kbd
                aria-hidden="true"
                className="hidden xl:inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-mono font-semibold text-muted bg-paper border border-line rounded leading-none"
              >
                /
              </kbd>
            </button>

            <Link
              to="/orders"
              className="hidden xl:inline-flex items-center gap-1.5 h-9 px-2.5 rounded-full border border-transparent hover:border-line hover:bg-surface text-xs font-semibold text-ink transition-colors whitespace-nowrap"
            >
              <Package className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
              <span>Orders</span>
            </Link>

            <Link
              to="/shop?saved=1"
              aria-label={`Saved varieties (${wishlist.length})`}
              title={`Saved (${wishlist.length})`}
              className="inline-flex items-center gap-1 h-9 px-2.5 rounded-full border border-transparent hover:border-line hover:bg-surface text-xs font-semibold text-ink transition-colors"
            >
              <Heart
                className={`w-4 h-4 ${
                  wishlist.length > 0 ? 'text-terracotta fill-terracotta' : 'text-muted'
                }`}
                aria-hidden="true"
              />
              {wishlist.length > 0 && (
                <span className="tabular-nums text-[11px] font-bold text-ink">
                  {wishlist.length}
                </span>
              )}
            </Link>

            {user ? (
              <div className="flex items-center gap-1.5">
                {isStaffRole(user.role) && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1.5 h-9 px-2.5 lg:px-3 rounded-full bg-haldi-soft border border-haldi/35 text-haldi hover:bg-haldi hover:text-white text-xs font-bold transition-colors whitespace-nowrap"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="hidden lg:inline">
                      Admin ({ROLE_META[user.role].shortLabel})
                    </span>
                    <span className="lg:hidden">Admin</span>
                  </Link>
                )}
                <div className="flex items-center gap-1.5 h-9 border border-line bg-surface rounded-full px-3 text-xs">
                  <span className="font-semibold text-ink max-w-[82px] truncate block">
                    {user.businessName}
                  </span>
                  <button
                    type="button"
                    onClick={logout}
                    title="Sign out"
                    aria-label="Sign out"
                    className="text-muted hover:text-terracotta transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 h-9 border border-line bg-surface hover:border-forest text-ink text-xs font-semibold px-3 rounded-full transition-colors whitespace-nowrap"
              >
                <User className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                <span>Sign in</span>
              </Link>
            )}

            <button
              type="button"
              onClick={openDrawer}
              key={`cart-btn-${lastAddedAt}`}
              className={`inline-flex items-center gap-1.5 h-9 px-3 lg:px-3.5 rounded-full transition-all whitespace-nowrap cursor-pointer active:scale-[0.98] ${
                totalCount > 0
                  ? 'bg-forest hover:bg-forest-dark text-white shadow-[0_4px_14px_rgba(27,67,50,0.22)]'
                  : 'bg-surface border border-line hover:border-forest text-ink'
              } ${lastAddedAt > 0 ? 'ug-badge-pop' : ''}`}
              aria-label={`Open harvest bag with ${totalCount} ${totalCount === 1 ? 'item' : 'items'}`}
            >
              <ShoppingBag
                className={`w-4 h-4 shrink-0 ${
                  totalCount > 0 ? 'text-white' : 'text-forest'
                }`}
                aria-hidden="true"
              />
              <span className="hidden lg:inline text-xs font-bold">Bag</span>
              {totalCount > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-terracotta text-white text-[11px] font-bold inline-flex items-center justify-center tabular-nums">
                  {totalCount > 99 ? '99+' : totalCount}
                </span>
              )}
            </button>
          </div>
        </WmContainer>

        {/* Mobile Menu Drawer (Secondary Links & Account) */}
        {mobileOpen && (
          <nav
            className="md:hidden border-t border-line bg-surface px-4 py-3.5 flex flex-col gap-1"
            aria-label="Mobile"
          >
            {MOBILE_NAV_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`text-sm font-semibold py-2.5 px-3 rounded-lg transition-colors ${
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
                className="inline-flex items-center gap-2 text-sm font-semibold text-haldi py-2.5 px-3 rounded-lg hover:bg-haldi-soft"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>Admin Dashboard ({ROLE_META[user.role].shortLabel})</span>
              </NavLink>
            )}

            <div className="mt-2 pt-3 border-t border-line">
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                  }}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-terracotta py-2 px-3"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>Sign out ({user.businessName})</span>
                </button>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-forest py-2 px-3"
                >
                  <User className="w-4 h-4" aria-hidden="true" />
                  <span>Sign in / Account</span>
                </Link>
              )}
            </div>
          </nav>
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
                  className="text-muted hover:text-ink p-1 rounded-full cursor-pointer"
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

      <main className="flex-1">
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
              className="inline-block mb-4"
              aria-label="Utkal Greens — Go to home"
            >
              <img
                src={utkalLogo}
                alt="Utkal Microgreens"
                className="h-16 w-auto object-contain block mix-blend-multiply"
                loading="lazy"
              />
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
                <Package className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
                <span>100 g, 500 g, and 1 kg packs</span>
              </li>
              <li className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
                <span>India-only chilled delivery (INR)</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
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
                <span>Subscribed to weekly harvest alerts.</span>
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
            <PaymentBadges compact />
          </WmContainer>
        </div>
      </footer>

      <CartDrawer />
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
                        className={`w-5 h-5 ${isHome ? 'fill-forest/20 stroke-[2.2]' : ''}`}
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
                        className={`w-5 h-5 ${isShop ? 'fill-forest/20 stroke-[2.2]' : ''}`}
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
                            ? 'fill-terracotta text-terracotta stroke-[2.2]'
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
                    className="relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-muted hover:text-forest transition-colors cursor-pointer active:scale-95"
                  >
                    <span className="relative px-2.5 py-0.5 rounded-full">
                      <ShoppingBag
                        className={`w-5 h-5 ${
                          totalCount > 0 ? 'fill-forest/15 text-forest stroke-[2.1]' : ''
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
                            isAccount ? 'fill-haldi/20 stroke-[2.2]' : ''
                          }`}
                          aria-hidden="true"
                        />
                      ) : user ? (
                        <Package
                          className={`w-5 h-5 ${isAccount ? 'fill-forest/20 stroke-[2.2]' : ''}`}
                          aria-hidden="true"
                        />
                      ) : (
                        <User
                          className={`w-5 h-5 ${isAccount ? 'fill-forest/20 stroke-[2.2]' : ''}`}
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
