import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Camera,
  Check,
  ChevronRight,
  Clock,
  Film,
  Heart,
  Loader2,
  MapPin,
  Minus,
  Plus,
  RefreshCw,
  Share2,
  ShoppingBag,
  Sprout,
  Star,
  ThermometerSnowflake,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import { FreshnessAssuredIcon } from '../components/icons/UtkalIcons';
import {
  formatINR,
  MicrogreenProduct,
  PACK_LABELS,
  PackSize,
} from '../data/products';
import { useCatalog } from '../context/CatalogContext';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import {
  compressReviewPhoto,
  useReviews,
} from '../context/ReviewsContext';
import { useShopPreferences } from '../context/ShopPreferencesContext';
import { useLocationPin } from '../context/LocationContext';
import { posthog } from '../lib/posthog';
import { useToast } from '../context/ToastContext';
import { ProductArtwork } from '../components/ProductArtwork';
import { ProductCard } from '../components/ProductCard';
import { usePageMeta } from '../hooks/usePageMeta';
import { WmContainer, WmSurface } from '../components/ui/WatermelonContainer';

const PACKS: PackSize[] = ['100g', '500g', '1kg'];

function getSavingsPercent(product: MicrogreenProduct, pack: PackSize): number {
  if (pack === '100g') return 0;
  const equivalent = product.prices['100g'] * (pack === '500g' ? 5 : 10);
  if (equivalent <= 0) return 0;
  return Math.max(0, Math.round(((equivalent - product.prices[pack]) / equivalent) * 100));
}

function getPer100g(product: MicrogreenProduct, pack: PackSize): number {
  const divisor = pack === '100g' ? 1 : pack === '500g' ? 5 : 10;
  return Math.round(product.prices[pack] / divisor);
}

export function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const { products } = useCatalog();
  const product = products.find((p) => p.slug === slug);

  const productJsonLd = useMemo(() => {
    if (!product) return null;
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://utkalmicrogreens-web.vercel.app';
    return {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: `${product.name} Microgreens`,
      description: product.description,
      image: product.image.startsWith('http') ? product.image : `${origin}${product.image}`,
      brand: {
        '@type': 'Brand',
        name: 'Utkal Microgreens',
      },
      sku: product.id,
      offers: {
        '@type': 'AggregateOffer',
        priceCurrency: 'INR',
        lowPrice: product.prices['100g'],
        highPrice: product.prices['1kg'],
        offerCount: 3,
        availability:
          product.inStock === false
            ? 'https://schema.org/OutOfStock'
            : 'https://schema.org/InStock',
        url: `${origin}/product/${product.slug}`,
      },
    };
  }, [product]);

  usePageMeta(
    product
      ? {
          title: `${product.name} Microgreens – 100 g, 500 g & 1 kg | Utkal Microgreens`,
          description: `${product.flavourNote}. Cut-to-order ${product.name} microgreens from Bhubaneswar, Odisha. Starting at ₹${product.prices['100g']} for 100 g with chilled 2°C–4°C dispatch.`,
          canonicalPath: `/product/${product.slug}`,
          ogImage: product.image,
          ogType: 'product',
          jsonLd: productJsonLd,
        }
      : {
          title: 'Variety Not Found (404) | Utkal Microgreens',
          description: 'This microgreen variety is not in our current catalog.',
          noIndex: true,
        }
  );
  const { addItem, openDrawer } = useCart();
  const { user } = useAuth();
  const { getProductReviews, getProductRating, submitProductReview } =
    useReviews();
  const { showToast } = useToast();
  const { isWishlisted, toggleWishlist, recentlyViewed, recordRecentlyViewed } =
    useShopPreferences();
  const { pinCode: savedPin, deliveryInfo, updatePinCode } = useLocationPin();
  const navigate = useNavigate();

  const [pack, setPack] = useState<PackSize>('500g');
  const [frequency, setFrequency] = useState<'one-time' | 'weekly'>('one-time');
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [pinInput, setPinInput] = useState(savedPin);
  const [pinResult, setPinResult] = useState<{ ok: boolean; message: string } | null>(
    deliveryInfo
  );
  const [showStickyMobileBar, setShowStickyMobileBar] = useState(false);
  const [activeMedia, setActiveMedia] = useState<'video' | number>(0);
  const [scrollProgress, setScrollProgress] = useState(0);

  // Customer product review form state (logged-in users + low-res WebP photo)
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewCity, setReviewCity] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewPhotoUrl, setReviewPhotoUrl] = useState('');
  const [reviewPhotoKb, setReviewPhotoKb] = useState(0);
  const [reviewPhotoBusy, setReviewPhotoBusy] = useState(false);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState(false);

  const buyCtaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const maxScroll = doc.scrollHeight - window.innerHeight;
      if (maxScroll <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.min(1, Math.max(0, window.scrollY / maxScroll)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (product?.slug) {
      recordRecentlyViewed(product.slug);
      setQty(1);
      setPack('500g');
      setFrequency('one-time');
      setActiveMedia(0);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [product?.slug, recordRecentlyViewed]);

  useEffect(() => {
    const el = buyCtaRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyMobileBar(!entry.isIntersecting);
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [product?.id]);

  // Frequently Bought Together: current product + 2 complementary varieties
  const fbtProducts = useMemo(() => {
    if (!product) return [];
    const others = products.filter(
      (p) => p.id !== product.id && p.inStock !== false
    );
    const sameFocus = others.filter((p) =>
      p.buyerFocus.some((bf) => product.buyerFocus.includes(bf))
    );
    const picks = [...sameFocus, ...others].filter(
      (p, idx, arr) => arr.findIndex((x) => x.id === p.id) === idx
    );
    return [product, ...picks.slice(0, 2)];
  }, [product, products]);

  const [fbtSelected, setFbtSelected] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const initial: Record<string, boolean> = {};
    fbtProducts.forEach((p) => {
      initial[p.id] = true;
    });
    setFbtSelected(initial);
  }, [fbtProducts]);

  // Related varieties (4 items excluding current)
  const relatedProducts = useMemo(() => {
    if (!product) return [];
    const others = products.filter(
      (p) => p.id !== product.id && p.inStock !== false
    );
    const scored = [...others].sort((a, b) => {
      const aMatch =
        (a.flavour === product.flavour ? 2 : 0) +
        (a.buyerFocus.some((bf) => product.buyerFocus.includes(bf)) ? 1 : 0);
      const bMatch =
        (b.flavour === product.flavour ? 2 : 0) +
        (b.buyerFocus.some((bf) => product.buyerFocus.includes(bf)) ? 1 : 0);
      return bMatch - aMatch;
    });
    return scored.slice(0, 4);
  }, [product, products]);

  const recentOtherProducts = useMemo(() => {
    if (!product) return [];
    return recentlyViewed
      .filter((s) => s !== product.slug)
      .map((s) => products.find((p) => p.slug === s))
      .filter((p): p is MicrogreenProduct => Boolean(p));
  }, [recentlyViewed, products, product]);

  if (!product) {
    return (
      <WmContainer className="py-20">
        <h1 className="text-3xl font-semibold text-ink">Variety not found</h1>
        <p className="mt-3 text-muted">
          This micro-green variety is not in our current catalog.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-flex items-center gap-2 bg-terracotta hover:bg-terracotta-hover text-white font-semibold px-5 py-3 rounded-lg text-sm"
        >
          <span>Back to shop</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </WmContainer>
    );
  }

  const saved = isWishlisted(product.id);
  const baseUnitPrice = product.prices[pack];
  const effectiveUnitPrice =
    frequency === 'weekly' ? Math.round(baseUnitPrice * 0.9) : baseUnitPrice;
  const lineTotal = effectiveUnitPrice * qty;

  const handleAdd = () => {
    addItem(product.id, pack, qty, { cadence: frequency });
    setAdded(true);
    openDrawer();
    window.setTimeout(() => setAdded(false), 1600);
  };

  const handleBuyNow = () => {
    addItem(product.id, pack, qty, { cadence: frequency });
    if (user) {
      navigate('/checkout');
    } else {
      navigate('/login', {
        state: {
          from: { pathname: '/checkout' },
          reason: 'Sign in or create an account to confirm your delivery address and place your order.',
        },
      });
    }
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const handlePinCheck = (e: React.FormEvent) => {
    e.preventDefault();
    setPinResult(updatePinCode(pinInput));
  };

  const fbtCheckedList = fbtProducts.filter((p) => fbtSelected[p.id]);
  const fbtTotal = fbtCheckedList.reduce((sum, p) => sum + p.prices['500g'], 0);

  const handleAddFbt = () => {
    if (fbtCheckedList.length === 0) return;
    fbtCheckedList.forEach((p) => addItem(p.id, '500g', 1));
    openDrawer();
  };

  const liveProductReviews = getProductReviews(product.id);
  const liveProductRating = getProductRating(product.id);

  const handleReviewPhotoChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReviewError('');
    setReviewPhotoBusy(true);
    try {
      const { dataUrl, sizeKb } = await compressReviewPhoto(file);
      setReviewPhotoUrl(dataUrl);
      setReviewPhotoKb(sizeKb);
    } catch (err) {
      setReviewError(
        err instanceof Error ? err.message : 'Could not process image.'
      );
    } finally {
      setReviewPhotoBusy(false);
      e.target.value = '';
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError('');
    setReviewSuccess(false);
    setReviewSubmitting(true);
    try {
      const res = await submitProductReview({
        productId: product.id,
        rating: reviewRating,
        title: reviewTitle,
        comment: reviewComment,
        authorCity: reviewCity,
        photoUrl: reviewPhotoUrl || undefined,
      });
      if (!res.ok) {
        setReviewError(res.error || 'Unable to submit review.');
        return;
      }
      setReviewTitle('');
      setReviewCity('');
      setReviewComment('');
      setReviewPhotoUrl('');
      setReviewPhotoKb(0);
      setReviewRating(5);
      posthog.capture('product_review_submitted', {
        product_id: product.id,
        rating: reviewRating,
        has_photo: Boolean(reviewPhotoUrl),
      });
      setReviewSuccess(true);
      showToast('Review submitted — visible publicly once approved by Admin');
    } finally {
      setReviewSubmitting(false);
    }
  };

  return (
    <div className="bg-paper pb-24 md:pb-0">
      {/* Ultra-thin 2px GPU-composited reading progress hairline */}
      <div
        aria-hidden="true"
        className="fixed top-0 inset-x-0 z-50 h-[2px] pointer-events-none"
      >
        <div
          className="h-full bg-forest origin-left transition-transform duration-75"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
      </div>

      <WmContainer className="py-8 sm:py-12">
        {/* Top Breadcrumb + Utility Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-7">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs text-muted"
          >
            <Link to="/" className="hover:text-forest transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <Link to="/shop" className="hover:text-forest transition-colors">
              Shop
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="font-semibold text-ink">{product.name}</span>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-pressed={saved}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                saved
                  ? 'bg-surface border-terracotta/40 text-terracotta'
                  : 'bg-surface border-line text-ink hover:border-forest'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-terracotta' : ''}`} />
              <span>{saved ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line bg-surface text-xs font-semibold text-ink hover:border-forest transition-colors cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                  <span className="text-forest">Link copied</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
                  <span>Share</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Main 2-Column PDP Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Column: Multi-Media Gallery + Farm Specs */}
          <div className="lg:col-span-5">
            {(() => {
              const allImages = [
                product.image,
                ...(product.gallery || []).filter((img) => img && img !== product.image),
              ];
              const ytMatch = product.videoUrl?.match(
                /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/
              );
              const ytEmbed = ytMatch
                ? `https://www.youtube.com/embed/${ytMatch[1]}`
                : null;
              const selectedImg =
                typeof activeMedia === 'number'
                  ? allImages[activeMedia] || product.image
                  : product.image;

              return (
                <>
                  <div className="relative border border-line rounded-2xl overflow-hidden bg-surface shadow-[0_6px_24px_rgba(26,31,28,0.05)]">
                    {activeMedia === 'video' && product.videoUrl ? (
                      <div className="aspect-[4/3] bg-stone rounded-2xl overflow-hidden">
                        {ytEmbed ? (
                          <iframe
                            src={ytEmbed}
                            title={`${product.name} video`}
                            className="w-full h-full rounded-2xl border-0 block"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        ) : (
                          <video
                            src={product.videoUrl}
                            controls
                            className="w-full h-full object-cover rounded-2xl block"
                          />
                        )}
                      </div>
                    ) : selectedImg === product.image ? (
                      <ProductArtwork product={product} className="aspect-[4/3]" />
                    ) : (
                      <div className="aspect-[4/3] bg-stone">
                        <img
                          src={selectedImg}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-md bg-paper/95 border border-line text-xs font-semibold text-forest pointer-events-none">
                      {product.flavour}
                    </span>
                  </div>

                  {(allImages.length > 1 || product.videoUrl) && (
                    <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
                      {allImages.map((src, idx) => (
                        <button
                          key={`${src.slice(0, 24)}-${idx}`}
                          type="button"
                          onClick={() => setActiveMedia(idx)}
                          aria-label={`View photo ${idx + 1}`}
                          className={`w-16 h-14 rounded-lg overflow-hidden border shrink-0 cursor-pointer transition-all ${
                            activeMedia === idx
                              ? 'border-forest ring-2 ring-forest/25'
                              : 'border-line opacity-75 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={src}
                            alt={`${product.name} thumbnail ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}

                      {product.videoUrl && (
                        <button
                          type="button"
                          onClick={() => setActiveMedia('video')}
                          aria-label="Play product video"
                          className={`w-16 h-14 rounded-lg border shrink-0 flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer transition-all ${
                            activeMedia === 'video'
                              ? 'bg-forest text-white border-forest'
                              : 'bg-surface text-ink border-line hover:border-forest'
                          }`}
                        >
                          <Film className="w-4 h-4" aria-hidden="true" />
                          <span>Video</span>
                        </button>
                      )}
                    </div>
                  )}
                </>
              );
            })()}

            <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
              <div className="bg-surface border border-line rounded-xl p-4">
                <p className="text-muted text-[11px] uppercase tracking-wider font-semibold flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                  <span>Harvest Cycle</span>
                </p>
                <p className="mt-1 font-semibold text-ink tabular-nums">
                  {product.harvestDays}
                </p>
              </div>
              <div className="bg-surface border border-line rounded-xl p-4">
                <p className="text-muted text-[11px] uppercase tracking-wider font-semibold flex items-center gap-1.5">
                  <ThermometerSnowflake className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                  <span>Storage Temp</span>
                </p>
                <p className="mt-1 font-semibold text-ink tabular-nums">
                  {product.storageTemp}
                </p>
              </div>
              <div className="bg-surface border border-line rounded-xl p-4">
                <p className="text-muted text-[11px] uppercase tracking-wider font-semibold flex items-center gap-1.5">
                  <Sprout className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                  <span>Shelf Life</span>
                </p>
                <p className="mt-1 font-semibold text-ink">
                  {product.shelfLifeDays}
                </p>
              </div>
              <div className="bg-surface border border-line rounded-xl p-4">
                <p className="text-muted text-[11px] uppercase tracking-wider font-semibold flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                  <span>Dispatch</span>
                </p>
                <p className="mt-1 font-semibold text-ink">Pan-India · 0% GST</p>
              </div>
            </div>

            <div className="mt-4 p-4 rounded-xl bg-forest-soft/70 border border-forest/15 flex items-center gap-3 text-xs text-forest">
              <FreshnessAssuredIcon className="w-9 h-9 shrink-0" />
              <p className="leading-relaxed">
                <span className="font-semibold">Utkal Freshness Assured:</span> Cut dry at 5:00 AM
                and cold-packed. Free replacement if any punnet arrives wilted.
              </p>
            </div>
          </div>

          {/* Right Column: Amazon/Flipkart-Grade Buy Box */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-forest-soft text-forest text-xs font-semibold">
                <Check className="w-3 h-3" aria-hidden="true" />
                <span>In Stock · Cut to Order</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-haldi-soft border border-haldi/20 text-ink text-xs font-semibold">
                <FreshnessAssuredIcon className="w-4 h-4 shrink-0" />
                <span>Utkal Assured</span>
              </span>
              {liveProductRating && (
                <a
                  href="#reviews"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink hover:text-forest transition-colors"
                >
                  <span className="inline-flex items-center gap-0.5 text-haldi">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < Math.round(liveProductRating.avg)
                            ? 'fill-haldi text-haldi'
                            : 'text-line'
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  </span>
                  <span className="tabular-nums">{liveProductRating.avg.toFixed(1)}</span>
                  <span className="text-muted font-normal tabular-nums">
                    ({liveProductRating.count}{' '}
                    {liveProductRating.count === 1 ? 'review' : 'reviews'})
                  </span>
                </a>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl font-semibold text-ink">
              {product.name} Micro-Greens
            </h1>
            <p className="text-sm text-muted italic mt-1">{product.botanicalName}</p>

            <p className="mt-4 text-base text-ink leading-relaxed">
              {product.description}
            </p>

            {/* Buy Box Surface */}
            <WmSurface className="mt-6 p-5 sm:p-6">
              {/* 1. Pack Size with Per-100g Economics */}
              <div className="flex items-center justify-between gap-2 mb-3">
                <p className="text-xs font-semibold text-muted uppercase tracking-wider">
                  1. Select pack size
                </p>
                <span className="text-xs text-forest font-semibold">
                  0% GST · Fresh Produce
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5" role="group" aria-label="Pack size">
                {PACKS.map((size) => {
                  const active = pack === size;
                  const save = getSavingsPercent(product, size);
                  const per100 = getPer100g(product, size);

                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setPack(size)}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer relative ${
                        active
                          ? 'bg-forest text-white border-forest'
                          : 'bg-paper text-ink border-line hover:border-forest'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-sm font-semibold">{size}</span>
                        {save > 0 && (
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded tabular-nums ${
                              active
                                ? 'bg-white/20 text-white'
                                : 'bg-haldi-soft text-haldi'
                            }`}
                          >
                            -{save}%
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-semibold mt-1 tabular-nums">
                        {formatINR(product.prices[size])}
                      </div>
                      <div
                        className={`text-[10px] sm:text-[11px] mt-0.5 tabular-nums whitespace-nowrap ${
                          active ? 'text-forest-soft/90' : 'text-muted'
                        }`}
                      >
                        {formatINR(per100)}/100g
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* 2. Purchase Frequency (Subscribe & Save 10%) */}
              <div className="mt-5">
                <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-2.5">
                  2. Delivery frequency
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setFrequency('one-time')}
                    className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      frequency === 'one-time'
                        ? 'bg-forest-soft/70 border-forest text-ink'
                        : 'bg-paper border-line text-ink hover:border-forest'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">One-time order</span>
                      <span className="text-sm font-semibold tabular-nums">
                        {formatINR(baseUnitPrice)}
                      </span>
                    </div>
                    <p className="text-xs text-muted mt-0.5">
                      Single chilled dispatch in next harvest slot
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFrequency('weekly')}
                    className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      frequency === 'weekly'
                        ? 'bg-forest-soft/70 border-forest text-ink'
                        : 'bg-paper border-line text-ink hover:border-forest'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                        <RefreshCw className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                        <span>Weekly auto-harvest</span>
                      </span>
                      <span className="text-[11px] font-semibold text-haldi bg-haldi-soft px-2 py-0.5 rounded">
                        Save 10%
                      </span>
                    </div>
                    <p className="text-xs text-muted mt-0.5 tabular-nums">
                      {formatINR(Math.round(baseUnitPrice * 0.9))} / pack · Pause or skip anytime
                    </p>
                  </button>
                </div>
              </div>

              {/* 3. Total + Qty + Dual CTA */}
              <div ref={buyCtaRef} className="mt-6 pt-5 border-t border-line">
                <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
                  <div>
                    <p className="text-xs text-muted">
                      {PACK_LABELS[pack]}
                      {frequency === 'weekly' ? ' · Weekly supply (-10%)' : ''}
                    </p>
                    <div className="flex items-baseline gap-2 mt-0.5">
                      <span className="text-3xl font-semibold text-ink tabular-nums">
                        {formatINR(lineTotal)}
                      </span>
                      {frequency === 'weekly' && (
                        <span className="text-sm text-muted line-through tabular-nums">
                          {formatINR(baseUnitPrice * qty)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="inline-flex items-center border border-line rounded-lg bg-paper">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="w-11 h-11 inline-flex items-center justify-center text-ink hover:bg-stone transition-colors cursor-pointer rounded-l-lg"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-10 text-center text-sm font-semibold tabular-nums">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => q + 1)}
                      className="w-11 h-11 inline-flex items-center justify-center text-ink hover:bg-stone transition-colors cursor-pointer rounded-r-lg"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Dual CTA: Add to Bag + Buy Now */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={handleAdd}
                    className={`inline-flex items-center justify-center gap-2 px-6 min-h-[48px] rounded-xl text-sm font-semibold transition-colors cursor-pointer active:scale-[0.98] ${
                      added
                        ? 'bg-forest text-white'
                        : 'bg-terracotta hover:bg-terracotta-hover text-white'
                    }`}
                  >
                    {added ? (
                      <>
                        <Check className="w-4 h-4" aria-hidden="true" />
                        <span>Added to Bag</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                        <span>Add to Bag</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleBuyNow}
                    className="inline-flex items-center justify-center gap-2 px-6 min-h-[48px] rounded-xl text-sm font-semibold bg-forest hover:bg-forest-dark text-white transition-colors cursor-pointer active:scale-[0.98]"
                  >
                    <Zap className="w-4 h-4" aria-hidden="true" />
                    <span>Buy Now</span>
                  </button>
                </div>

                {/* Inline PIN-Code Delivery Estimator */}
                <div className="mt-5 pt-4 border-t border-line">
                  <form onSubmit={handlePinCheck} className="flex gap-2">
                    <div className="relative flex-1">
                      <MapPin
                        className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={pinInput}
                        onChange={(e) => {
                          setPinInput(e.target.value.replace(/\D/g, ''));
                          if (pinResult) setPinResult(null);
                        }}
                        placeholder="Check delivery PIN (e.g. 751024)"
                        aria-label="Delivery PIN code"
                        className="w-full bg-paper border border-line rounded-lg pl-9 pr-3 py-2 text-xs sm:text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:border-forest tabular-nums"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg border border-line bg-paper hover:border-forest text-xs font-semibold text-ink transition-colors cursor-pointer"
                    >
                      Check ETA
                    </button>
                  </form>
                  {pinResult && (
                    <p
                      className={`mt-2 text-xs font-medium flex items-start gap-1.5 ${
                        pinResult.ok ? 'text-forest' : 'text-terracotta'
                      }`}
                    >
                      <Truck className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{pinResult.message}</span>
                    </p>
                  )}
                </div>
              </div>
            </WmSurface>

            {/* Culinary Uses & Nutrients */}
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <WmSurface className="p-5">
                <h2 className="text-base font-semibold text-ink mb-2.5">
                  Culinary &amp; Gym Uses
                </h2>
                <ul className="space-y-2 text-sm text-muted">
                  {product.culinaryUses.map((use) => (
                    <li key={use} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-forest shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{use}</span>
                    </li>
                  ))}
                </ul>
              </WmSurface>

              <WmSurface className="p-5">
                <h2 className="text-base font-semibold text-ink mb-2.5">
                  Notable Nutrients
                </h2>
                <div className="flex flex-wrap gap-2">
                  {product.keyNutrients.map((n) => (
                    <span
                      key={n}
                      className="text-xs font-semibold px-2.5 py-1 rounded-md bg-forest-soft text-forest"
                    >
                      {n}
                    </span>
                  ))}
                </div>
                <p className="mt-4 text-xs text-muted leading-relaxed">
                  Best for: <span className="font-semibold text-ink">{product.buyerFocus.join(' · ')}</span>
                </p>
              </WmSurface>
            </div>
          </div>
        </div>

        {/* Frequently Bought Together (1-Click Combo) */}
        {fbtProducts.length === 3 && (
          <section className="mt-14 pt-10 border-t border-line">
            <p className="text-xs font-semibold uppercase tracking-wider text-forest mb-1">
              Smart Pairing
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold text-ink mb-6">
              Frequently Bought Together
            </h2>

            <WmSurface className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
                {fbtProducts.map((item, idx) => {
                  const checked = Boolean(fbtSelected[item.id]);
                  return (
                    <label
                      key={item.id}
                      className={`p-3.5 rounded-xl border transition-colors cursor-pointer flex sm:flex-col items-center sm:items-stretch gap-3 ${
                        checked
                          ? 'bg-paper border-forest'
                          : 'bg-surface border-line opacity-65'
                      }`}
                    >
                      <div className="flex items-center sm:justify-between sm:w-full gap-2 shrink-0 sm:mb-1">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setFbtSelected((prev) => ({
                              ...prev,
                              [item.id]: !prev[item.id],
                            }))
                          }
                          className="w-4 h-4 accent-forest cursor-pointer shrink-0"
                        />
                        {idx === 0 && (
                          <span className="hidden sm:inline text-[10px] font-semibold uppercase tracking-wider text-forest bg-forest-soft px-2 py-0.5 rounded">
                            This item
                          </span>
                        )}
                      </div>
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-14 h-14 sm:w-full sm:h-28 rounded-lg object-cover border border-line shrink-0"
                        loading="lazy"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-semibold text-ink truncate">
                            {item.name}
                          </p>
                          {idx === 0 && (
                            <span className="sm:hidden text-[10px] font-semibold uppercase tracking-wider text-forest bg-forest-soft px-1.5 py-0.5 rounded shrink-0">
                              This item
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted tabular-nums mt-0.5 whitespace-nowrap">
                          500 g · {formatINR(item.prices['500g'])}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>

              <div className="lg:col-span-4 lg:border-l lg:border-line lg:pl-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Selected Combo ({fbtCheckedList.length} × 500 g)
                </p>
                <p className="mt-1 text-2xl font-semibold text-ink tabular-nums">
                  {formatINR(fbtTotal)}
                </p>
                <p className="mt-1 text-xs text-forest font-medium">
                  {fbtTotal >= 999
                    ? 'Qualifies for free chilled delivery'
                    : 'Add 500 g kitchen packs together'}
                </p>
                <button
                  type="button"
                  disabled={fbtCheckedList.length === 0}
                  onClick={handleAddFbt}
                  className="mt-4 w-full inline-flex items-center justify-center gap-2 bg-terracotta hover:bg-terracotta-hover disabled:bg-stone disabled:text-muted text-white text-sm font-semibold px-5 min-h-[44px] rounded-xl transition-colors cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                  <span>
                    Add Selected ({fbtCheckedList.length}) to Bag
                  </span>
                </button>
              </div>
            </WmSurface>
          </section>
        )}

        {/* Verified Customer Reviews (Live Supabase + Low-Res Photo Upload) */}
        <section id="reviews" className="mt-14 pt-10 border-t border-line scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-forest mb-1">
                Verified Customer Reviews
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold text-ink">
                Reviews for {product.name}
              </h2>
            </div>

            {liveProductRating && (
              <div className="flex items-center gap-2.5 bg-surface border border-line rounded-xl px-4 py-2.5">
                <span className="text-2xl font-semibold text-ink tabular-nums">
                  {liveProductRating.avg.toFixed(1)}
                </span>
                <div>
                  <div className="flex items-center gap-0.5 text-haldi">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < Math.round(liveProductRating.avg)
                            ? 'fill-haldi text-haldi'
                            : 'text-line'
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-muted tabular-nums">
                    Based on {liveProductRating.count}{' '}
                    {liveProductRating.count === 1 ? 'review' : 'reviews'}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Real Reviews List */}
            <div className="lg:col-span-7">
              {liveProductReviews.length === 0 ? (
                <WmSurface className="p-6 sm:p-8 text-center">
                  <p className="font-semibold text-ink text-base">
                    No approved reviews for {product.name} yet
                  </p>
                  <p className="mt-1.5 text-xs sm:text-sm text-muted max-w-md mx-auto">
                    We never display fabricated ratings. Be the first signed-in
                    customer to share your experience and a quick pack photo.
                  </p>
                </WmSurface>
              ) : (
                <div className="space-y-4">
                  {liveProductReviews.map((r) => (
                    <WmSurface key={r.id} className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-0.5 text-haldi">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3.5 h-3.5 ${
                                i < r.rating ? 'fill-haldi text-haldi' : 'text-line'
                              }`}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                        {!r.approved && (
                          <span className="px-2 py-0.5 rounded-md bg-haldi-soft text-haldi text-[11px] font-bold">
                            Pending Admin Approval
                          </span>
                        )}
                      </div>

                      {r.title && (
                        <p className="mt-2 font-bold text-sm text-ink">{r.title}</p>
                      )}
                      <p className="mt-1.5 text-sm text-ink leading-relaxed">
                        &ldquo;{r.comment}&rdquo;
                      </p>

                      {r.photoUrl && (
                        <div className="mt-3">
                          <img
                            src={r.photoUrl}
                            alt={`Customer photo of ${product.name}`}
                            className="w-28 h-28 rounded-lg object-cover border border-line bg-stone"
                            loading="lazy"
                          />
                        </div>
                      )}

                      <div className="mt-4 pt-3 border-t border-line flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <span className="font-semibold text-ink">{r.authorName}</span>
                          {r.authorCity && (
                            <span className="text-muted"> · {r.authorCity}</span>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-forest bg-forest-soft px-2 py-0.5 rounded">
                          <Check className="w-3 h-3" aria-hidden="true" />
                          <span>
                            {r.accountKind === 'business' ? 'B2B Buyer' : 'Home Buyer'}
                          </span>
                        </span>
                      </div>
                    </WmSurface>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Write a Product Review (Logged-in Users Only + Low-Res Photo) */}
            <WmSurface className="lg:col-span-5 p-5 sm:p-6">
              <h3 className="text-lg font-bold text-ink">
                Write a review for {product.name}
              </h3>

              {!user?.id ? (
                <div className="mt-3">
                  <p className="text-xs sm:text-sm text-muted leading-relaxed">
                    Only signed-in customers can post product reviews and attach
                    low-res pack photos.
                  </p>
                  <Link
                    to="/login"
                    state={{
                      from: { pathname: `/product/${product.slug}` },
                      reason: `Sign in to share your review for ${product.name}.`,
                    }}
                    className="mt-4 w-full min-h-[46px] px-5 rounded-xl bg-forest hover:bg-forest-dark text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>Sign in to Write a Review</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleReviewSubmit} className="mt-4 space-y-3.5">
                  <div>
                    <p className="text-xs font-semibold text-ink mb-1.5">
                      Your Rating *
                    </p>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((starVal) => (
                        <button
                          key={starVal}
                          type="button"
                          onClick={() => setReviewRating(starVal)}
                          aria-label={`Rate ${starVal} out of 5 stars`}
                          className="p-1 cursor-pointer"
                        >
                          <Star
                            className={`w-6 h-6 transition-colors ${
                              starVal <= reviewRating
                                ? 'fill-haldi text-haldi'
                                : 'text-line hover:text-haldi/60'
                            }`}
                          />
                        </button>
                      ))}
                      <span className="ml-1 text-xs font-bold text-muted tabular-nums">
                        {reviewRating} / 5
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="rev-title"
                        className="block text-xs font-semibold text-ink mb-1"
                      >
                        Headline (optional)
                      </label>
                      <input
                        id="rev-title"
                        type="text"
                        maxLength={80}
                        value={reviewTitle}
                        onChange={(e) => setReviewTitle(e.target.value)}
                        placeholder="e.g. Super crisp stems"
                        className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-paper text-sm text-ink focus:outline-none focus:border-forest"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="rev-city"
                        className="block text-xs font-semibold text-ink mb-1"
                      >
                        City (optional)
                      </label>
                      <input
                        id="rev-city"
                        type="text"
                        maxLength={50}
                        value={reviewCity}
                        onChange={(e) => setReviewCity(e.target.value)}
                        placeholder="e.g. Bhubaneswar"
                        className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-paper text-sm text-ink focus:outline-none focus:border-forest"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="rev-comment"
                      className="block text-xs font-semibold text-ink mb-1"
                    >
                      Your Review *
                    </label>
                    <textarea
                      id="rev-comment"
                      rows={3}
                      required
                      minLength={10}
                      maxLength={600}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="How was freshness, crunch, and cold-pack delivery?"
                      className="w-full px-3 py-2.5 rounded-lg border border-line bg-paper text-sm text-ink focus:outline-none focus:border-forest"
                    />
                  </div>

                  {/* Low-Res Photo Upload (Auto-compressed to <=480px WebP) */}
                  <div>
                    <p className="text-xs font-semibold text-ink mb-1.5">
                      Add a Photo (optional · auto-compressed low-res WebP)
                    </p>
                    {reviewPhotoUrl ? (
                      <div className="flex items-center gap-3 p-2.5 rounded-xl bg-paper border border-line">
                        <img
                          src={reviewPhotoUrl}
                          alt="Compressed review preview"
                          className="w-14 h-14 rounded-lg object-cover border border-line shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-forest">
                            Low-res photo ready
                          </p>
                          <p className="text-[11px] text-muted tabular-nums">
                            Compressed WebP · ~{reviewPhotoKb} KB
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setReviewPhotoUrl('');
                            setReviewPhotoKb(0);
                          }}
                          aria-label="Remove photo"
                          className="p-1.5 rounded-lg text-muted hover:text-terracotta cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <label className="min-h-[44px] px-3.5 rounded-lg border border-dashed border-line hover:border-forest bg-paper flex items-center justify-center gap-2 text-xs font-semibold text-muted hover:text-forest cursor-pointer transition-colors">
                        {reviewPhotoBusy ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                            <span>Compressing to low-res WebP…</span>
                          </>
                        ) : (
                          <>
                            <Camera className="w-4 h-4" aria-hidden="true" />
                            <span>Attach Pack Photo (resized to 480px)</span>
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleReviewPhotoChange}
                          className="sr-only"
                        />
                      </label>
                    )}
                  </div>

                  {reviewError && (
                    <p className="text-xs font-semibold text-terracotta">
                      {reviewError}
                    </p>
                  )}
                  {reviewSuccess && (
                    <p className="text-xs font-semibold text-forest bg-forest-soft/75 border border-forest/20 rounded-lg px-3 py-2">
                      Thank you! Your review is saved and will appear publicly
                      once approved in Admin.
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={reviewSubmitting || reviewPhotoBusy}
                    className="w-full min-h-[48px] px-5 rounded-xl bg-terracotta hover:bg-terracotta-hover disabled:opacity-55 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    {reviewSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>Submitting…</span>
                      </>
                    ) : (
                      <span>Submit Product Review</span>
                    )}
                  </button>
                </form>
              )}
            </WmSurface>
          </div>
        </section>

        {/* Customers Also Viewed / Related Varieties */}
        {relatedProducts.length > 0 && (
          <section className="mt-14 pt-10 border-t border-line">
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-forest mb-1">
                  Keep Exploring
                </p>
                <h2 className="text-2xl sm:text-3xl font-semibold text-ink">
                  Customers Also Viewed
                </h2>
              </div>
              <Link
                to="/shop"
                className="inline-flex items-center gap-1 text-sm font-semibold text-forest hover:underline underline-offset-4"
              >
                <span>View all</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((rel) => (
                <ProductCard key={rel.id} product={rel} />
              ))}
            </div>
          </section>
        )}

        {/* Recently Viewed Strip */}
        {recentOtherProducts.length > 0 && (
          <section className="mt-14 pt-10 border-t border-line">
            <h2 className="text-xl font-semibold text-ink mb-5">Recently Viewed</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {recentOtherProducts.map((p) => (
                <Link
                  key={p.id}
                  to={`/product/${p.slug}`}
                  className="group bg-surface border border-line rounded-xl p-3 flex items-center gap-3 hover:border-forest transition-colors"
                >
                  <img
                    src={p.image}
                    alt={p.name}
                    className="w-12 h-12 rounded-lg object-cover border border-line shrink-0"
                    loading="lazy"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink group-hover:text-forest truncate">
                      {p.name}
                    </p>
                    <p className="text-xs font-semibold text-forest tabular-nums">
                      From {formatINR(p.prices['100g'])}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </WmContainer>

      {/* Sticky Mobile PDP Buy Bar */}
      <div
        className={`md:hidden fixed inset-x-0 bottom-0 z-40 bg-surface/95 backdrop-blur-sm border-t border-line px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(26,31,28,0.12)] transition-transform duration-200 ${
          showStickyMobileBar ? 'translate-y-0' : 'translate-y-full'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-base font-semibold text-ink tabular-nums leading-tight">
              {formatINR(lineTotal)}
            </p>
            <p className="text-[11px] text-muted truncate">
              {qty} × {pack}
              {frequency === 'weekly' ? ' · Weekly (-10%)' : ''}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleAdd}
              className="inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-lg bg-terracotta text-white text-xs font-semibold cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add</span>
            </button>
            <button
              type="button"
              onClick={handleBuyNow}
              className="inline-flex items-center gap-1 px-4 min-h-[44px] rounded-lg bg-forest text-white text-xs font-semibold cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Buy Now</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
