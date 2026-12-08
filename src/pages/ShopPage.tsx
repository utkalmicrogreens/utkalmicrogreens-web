import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpDown,
  ChevronRight,
  Heart,
  LayoutGrid,
  List,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  BuyerFocus,
  FlavourProfile,
  formatINR,
  MicrogreenProduct,
  PackSize,
} from '../data/products';
import { matchesProductQuery } from '../data/searchSynonyms';
import { useCatalog } from '../context/CatalogContext';
import { useShopPreferences } from '../context/ShopPreferencesContext';
import { ProductCard } from '../components/ProductCard';
import { QuickViewModal } from '../components/QuickViewModal';
import { CompareModal, CompareTray } from '../components/CompareModal';
import { usePageMeta } from '../hooks/usePageMeta';
import { WmContainer, WmSurface } from '../components/ui/WatermelonContainer';

type SortOption =
  | 'recommended'
  | 'price-asc'
  | 'price-desc'
  | 'harvest-fast'
  | 'shelf-long';

type PriceBand = 'all' | 'under-500' | '500-1000' | 'over-1000';

const BUYER_FILTERS: Array<'All' | BuyerFocus> = [
  'All',
  'Gyms & Smoothies',
  'Cafés & Plating',
  'Indian Kitchens',
];

const FLAVOUR_FILTERS: Array<'All' | FlavourProfile> = [
  'All',
  'Mild & Nutty',
  'Peppery & Sharp',
  'Sweet & Fresh',
];

const PACK_OPTIONS: Array<{ value: PackSize; label: string; hint: string }> = [
  { value: '100g', label: '100 g', hint: 'Trial punnet' },
  { value: '500g', label: '500 g', hint: 'Kitchen pack' },
  { value: '1kg', label: '1 kg', hint: 'Bulk tray' },
];

const SORT_LABELS: Record<SortOption, string> = {
  recommended: 'Recommended',
  'price-asc': 'Price: Low to High',
  'price-desc': 'Price: High to Low',
  'harvest-fast': 'Fastest Harvest',
  'shelf-long': 'Longest Shelf Life',
};

const PRICE_BANDS: Array<{ value: PriceBand; label: string }> = [
  { value: 'all', label: 'All prices' },
  { value: 'under-500', label: 'Under ₹500' },
  { value: '500-1000', label: '₹500 – ₹1,000' },
  { value: 'over-1000', label: '₹1,000+' },
];

function parseLeadingNumber(text: string): number {
  const m = text.match(/\d+/);
  return m ? Number(m[0]) : 99;
}

function parseMaxNumber(text: string): number {
  const matches = text.match(/\d+/g);
  if (!matches || matches.length === 0) return 0;
  return Math.max(...matches.map(Number));
}

export function ShopPage() {
  const { products } = useCatalog();
  usePageMeta({
    title: 'Shop Fresh Cut-to-Order Microgreens | Utkal Microgreens',
    description:
      'Shop 8 varieties of fresh indoor microgreens in 100 g trial punnets, 500 g kitchen packs, and 1 kg bulk trays. Cut dry in Bhubaneswar and dispatched chilled.',
    canonicalPath: '/shop',
  });
  const { wishlist, recentlyViewed } = useShopPreferences();
  const [searchParams] = useSearchParams();

  const [globalPack, setGlobalPack] = useState<PackSize>('500g');
  const [buyerFilter, setBuyerFilter] = useState<'All' | BuyerFocus>('All');
  const [flavourFilter, setFlavourFilter] = useState<'All' | FlavourProfile>('All');
  const [priceBand, setPriceBand] = useState<PriceBand>('all');
  const [savedOnly, setSavedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('recommended');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [query, setQuery] = useState('');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<MicrogreenProduct | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);

  useEffect(() => {
    const q = searchParams.get('q');
    const buyer = searchParams.get('buyer') as BuyerFocus | null;
    const flavour = searchParams.get('flavour') as FlavourProfile | null;
    const packParam = searchParams.get('pack') as PackSize | null;
    const savedParam = searchParams.get('saved');

    if (q !== null) setQuery(q);
    if (buyer && BUYER_FILTERS.includes(buyer)) {
      setBuyerFilter(buyer);
    } else if (searchParams.toString() === '') {
      setBuyerFilter('All');
    }
    if (flavour && FLAVOUR_FILTERS.includes(flavour)) setFlavourFilter(flavour);
    if (packParam === '100g' || packParam === '500g' || packParam === '1kg') {
      setGlobalPack(packParam);
    }
    if (savedParam === '1') setSavedOnly(true);
  }, [searchParams]);

  useEffect(() => {
    if (!mobileFilterOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileFilterOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [mobileFilterOpen]);

  const inStockProducts = useMemo(
    () => products.filter((p) => p.inStock !== false),
    [products]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = inStockProducts.filter((p) => {
      if (savedOnly && !wishlist.includes(p.id)) return false;
      if (buyerFilter !== 'All' && !p.buyerFocus.includes(buyerFilter)) {
        return false;
      }
      if (flavourFilter !== 'All' && p.flavour !== flavourFilter) {
        return false;
      }
      const activePrice = p.prices[globalPack];
      if (priceBand === 'under-500' && activePrice >= 500) return false;
      if (priceBand === '500-1000' && (activePrice < 500 || activePrice > 1000)) {
        return false;
      }
      if (priceBand === 'over-1000' && activePrice <= 1000) return false;

      if (q && !matchesProductQuery(p, q)) {
        return false;
      }
      return true;
    });

    const sorted = [...list];
    switch (sortBy) {
      case 'price-asc':
        sorted.sort((a, b) => a.prices[globalPack] - b.prices[globalPack]);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.prices[globalPack] - a.prices[globalPack]);
        break;
      case 'harvest-fast':
        sorted.sort(
          (a, b) => parseLeadingNumber(a.harvestDays) - parseLeadingNumber(b.harvestDays)
        );
        break;
      case 'shelf-long':
        sorted.sort(
          (a, b) => parseMaxNumber(b.shelfLifeDays) - parseMaxNumber(a.shelfLifeDays)
        );
        break;
      default:
        break;
    }
    return sorted;
  }, [
    inStockProducts,
    savedOnly,
    wishlist,
    buyerFilter,
    flavourFilter,
    priceBand,
    globalPack,
    query,
    sortBy,
  ]);

  const activeFilterCount =
    (buyerFilter !== 'All' ? 1 : 0) +
    (flavourFilter !== 'All' ? 1 : 0) +
    (priceBand !== 'all' ? 1 : 0) +
    (savedOnly ? 1 : 0) +
    (query.trim() ? 1 : 0);

  const resetAllFilters = () => {
    setBuyerFilter('All');
    setFlavourFilter('All');
    setPriceBand('all');
    setSavedOnly(false);
    setQuery('');
    setSortBy('recommended');
  };

  const recentProducts = useMemo(() => {
    return recentlyViewed
      .map((slug) => products.find((p) => p.slug === slug))
      .filter((p): p is MicrogreenProduct => Boolean(p));
  }, [recentlyViewed, products]);

  return (
    <div className="bg-paper">
      {/* Top Shop Header Band */}
      <section className="border-b border-line bg-stone/50 py-8 sm:py-10">
        <WmContainer>
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs text-muted mb-3"
          >
            <Link to="/" className="hover:text-forest transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="font-semibold text-ink">Shop Micro-Greens</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <h1 className="text-3xl sm:text-4xl font-semibold text-ink">
                Fresh Harvest Catalog
              </h1>
              <p className="mt-2 text-sm sm:text-base text-muted max-w-2xl">
                Cut-to-order micro-greens delivered chilled across India. Compare
                pack tiers below—all prices are in INR with 0% GST.
              </p>
            </div>

            {/* Global Pack Size Switcher */}
            <div className="bg-surface border border-line rounded-xl p-2 shrink-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted px-2 pb-1.5">
                Compare prices by pack size
              </p>
              <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Global pack size">
                {PACK_OPTIONS.map((opt) => {
                  const active = globalPack === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setGlobalPack(opt.value)}
                      className={`px-3 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-forest text-white'
                          : 'bg-paper text-ink hover:bg-stone'
                      }`}
                    >
                      <span className="block text-xs font-semibold leading-tight">
                        {opt.label}
                      </span>
                      <span
                        className={`block text-[10px] mt-0.5 ${
                          active ? 'text-forest-soft/90' : 'text-muted'
                        }`}
                      >
                        {opt.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </WmContainer>
      </section>

      {/* Mobile Sticky Sort & Filter Utility Bar */}
      <div className="md:hidden sticky top-[61px] z-20 bg-surface/95 backdrop-blur-sm border-b border-line px-4 py-2.5 flex items-center justify-between gap-2">
        <div className="relative flex-1">
          <ArrowUpDown
            className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort varieties"
            className="w-full h-10 bg-paper border border-line rounded-lg pl-8 pr-7 text-xs font-semibold text-ink focus:outline-none focus:border-forest"
          >
            {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => (
              <option key={key} value={key}>
                {SORT_LABELS[key]}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setMobileFilterOpen(true)}
          className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border border-line bg-paper text-xs font-semibold text-ink hover:border-forest cursor-pointer shrink-0"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
          <span>Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
        </button>

        <button
          type="button"
          onClick={() => setSavedOnly((v) => !v)}
          aria-pressed={savedOnly}
          className={`inline-flex items-center justify-center gap-1 min-h-[40px] px-3 rounded-lg border text-xs font-semibold cursor-pointer shrink-0 ${
            savedOnly
              ? 'bg-terracotta text-white border-terracotta'
              : 'bg-paper text-ink border-line'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${savedOnly ? 'fill-white' : 'text-terracotta'}`} />
          <span className="tabular-nums">{wishlist.length}</span>
        </button>
      </div>

      <WmContainer className="py-8 sm:py-12">
        {/* Desktop Utility & Faceted Filter Bar */}
        <WmSurface className="hidden md:block p-5 mb-7">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-line">
            {/* Search */}
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search
                className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search variety, flavour, or nutrient (e.g. Iron, Vitamin C)..."
                aria-label="Filter catalog"
                className="w-full bg-paper border border-line rounded-lg pl-10 pr-4 py-2.5 text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:border-forest"
              />
            </div>

            {/* Right Controls: Saved + Sort + View Mode */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setSavedOnly((v) => !v)}
                aria-pressed={savedOnly}
                className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  savedOnly
                    ? 'bg-terracotta text-white border-terracotta'
                    : 'bg-paper text-ink border-line hover:border-forest'
                }`}
              >
                <Heart
                  className={`w-3.5 h-3.5 ${
                    savedOnly ? 'fill-white' : 'text-terracotta'
                  }`}
                  aria-hidden="true"
                />
                <span>Saved ({wishlist.length})</span>
              </button>

              <div className="flex items-center gap-2">
                <label htmlFor="desktop-sort" className="text-xs font-semibold text-muted">
                  Sort:
                </label>
                <select
                  id="desktop-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="h-10 bg-paper border border-line rounded-lg px-3 text-xs font-semibold text-ink focus:outline-none focus:border-forest cursor-pointer"
                >
                  {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => (
                    <option key={key} value={key}>
                      {SORT_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>

              <div
                className="inline-flex items-center border border-line rounded-lg bg-paper p-0.5"
                role="group"
                aria-label="View mode"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  aria-pressed={viewMode === 'grid'}
                  className={`p-2 rounded-md transition-colors cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-forest text-white'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="List view"
                  aria-pressed={viewMode === 'list'}
                  className={`p-2 rounded-md transition-colors cursor-pointer ${
                    viewMode === 'list'
                      ? 'bg-forest text-white'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Facet Rows */}
          <div className="pt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-2">
                Buyer Use-Case
              </p>
              <div className="flex flex-wrap gap-1.5">
                {BUYER_FILTERS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setBuyerFilter(f)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                      buyerFilter === f
                        ? 'bg-forest text-white border-forest'
                        : 'bg-paper text-ink border-line hover:border-forest'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-2">
                Flavour Profile
              </p>
              <div className="flex flex-wrap gap-1.5">
                {FLAVOUR_FILTERS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFlavourFilter(f)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                      flavourFilter === f
                        ? 'bg-forest text-white border-forest'
                        : 'bg-paper text-ink border-line hover:border-forest'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-2">
                Price ({globalPack})
              </p>
              <select
                value={priceBand}
                onChange={(e) => setPriceBand(e.target.value as PriceBand)}
                aria-label="Filter by price"
                className="w-full bg-paper border border-line rounded-lg px-3 py-2 text-xs font-semibold text-ink focus:outline-none focus:border-forest cursor-pointer"
              >
                {PRICE_BANDS.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </WmSurface>

        {/* Results Count & Active Filter Chips */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <p className="text-sm text-muted tabular-nums">
            Showing <span className="font-semibold text-ink">{filtered.length}</span> of{' '}
            <span className="font-semibold text-ink">{inStockProducts.length}</span>{' '}
            varieties ({globalPack} prices)
          </p>

          {activeFilterCount > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {buyerFilter !== 'All' && (
                <button
                  type="button"
                  onClick={() => setBuyerFilter('All')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-forest-soft text-forest text-xs font-semibold cursor-pointer"
                >
                  <span>{buyerFilter}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {flavourFilter !== 'All' && (
                <button
                  type="button"
                  onClick={() => setFlavourFilter('All')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-forest-soft text-forest text-xs font-semibold cursor-pointer"
                >
                  <span>{flavourFilter}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {priceBand !== 'all' && (
                <button
                  type="button"
                  onClick={() => setPriceBand('all')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-forest-soft text-forest text-xs font-semibold cursor-pointer"
                >
                  <span>{PRICE_BANDS.find((b) => b.value === priceBand)?.label}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {savedOnly && (
                <button
                  type="button"
                  onClick={() => setSavedOnly(false)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-terracotta/10 text-terracotta text-xs font-semibold cursor-pointer"
                >
                  <span>Saved only</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {query.trim() && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-stone border border-line text-ink text-xs font-semibold cursor-pointer"
                >
                  <span>&ldquo;{query.trim()}&rdquo;</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-semibold text-terracotta hover:underline underline-offset-4 cursor-pointer ml-1"
              >
                Clear all
              </button>
            </div>
          )}
        </div>

        {/* Product Grid or List */}
        {filtered.length === 0 ? (
          <WmSurface className="py-16 px-6 text-center">
            <p className="text-lg font-semibold text-ink">
              {savedOnly && wishlist.length === 0
                ? 'You have not saved any varieties yet.'
                : 'No micro-greens match your current filters.'}
            </p>
            <p className="mt-1.5 text-sm text-muted">
              {savedOnly && wishlist.length === 0
                ? 'Tap the heart icon on any variety to bookmark it for quick reordering.'
                : 'Try broadening your flavour, price, or search criteria.'}
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-5 inline-flex items-center gap-2 bg-forest hover:bg-forest-dark text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors cursor-pointer"
            >
              Reset all filters
            </button>
          </WmSurface>
        ) : viewMode === 'list' ? (
          <div className="space-y-4">
            {filtered.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                defaultPack={globalPack}
                layout="list"
                onQuickView={setQuickViewProduct}
                showCompare
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filtered.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                defaultPack={globalPack}
                layout="grid"
                onQuickView={setQuickViewProduct}
                showCompare
              />
            ))}
          </div>
        )}

        {/* Recently Viewed Shelf */}
        {recentProducts.length > 0 && (
          <section className="mt-16 pt-10 border-t border-line">
            <div className="flex items-center justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-forest mb-1">
                  Pick Up Where You Left Off
                </p>
                <h2 className="text-2xl font-semibold text-ink">Recently Viewed</h2>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {recentProducts.map((p) => (
                <Link
                  key={p.id}
                  to={`/product/${p.slug}`}
                  className="group bg-surface border border-line rounded-xl p-3 flex items-center gap-3 hover:border-forest transition-colors"
                >
                  <img
                    src={p.image}
                    alt={p.name}
                    className="w-14 h-14 rounded-lg object-cover border border-line shrink-0"
                    loading="lazy"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink group-hover:text-forest truncate">
                      {p.name}
                    </p>
                    <p className="text-xs text-muted truncate">{p.flavour}</p>
                    <p className="text-xs font-semibold text-forest mt-0.5 tabular-nums">
                      From {formatINR(p.prices['100g'])}
                    </p>
                  </div>
                  <ArrowRight
                    className="w-4 h-4 text-muted group-hover:text-forest shrink-0 hidden sm:block"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          </section>
        )}
      </WmContainer>

      {/* Mobile Bottom Sheet Filter Drawer (unmounted when closed so no hidden focusable controls remain) */}
      {mobileFilterOpen && (
        <div className="md:hidden fixed inset-0 z-50">
          <div
            onClick={() => setMobileFilterOpen(false)}
            aria-hidden="true"
            className="absolute inset-0 bg-ink/40 backdrop-blur-[1px]"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filter varieties"
            className="absolute inset-x-0 bottom-0 max-h-[85vh] bg-paper rounded-t-2xl border-t border-line shadow-2xl flex flex-col"
          >
          <div className="px-5 py-4 bg-surface border-b border-line rounded-t-2xl flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">Filter Varieties</h2>
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              aria-label="Close filters"
              className="w-9 h-9 rounded-lg border border-line bg-paper inline-flex items-center justify-center text-ink"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 overflow-y-auto space-y-6">
            <div>
              <label
                htmlFor="mobile-shop-search"
                className="block text-xs font-semibold uppercase tracking-wider text-muted mb-2"
              >
                Search
              </label>
              <input
                id="mobile-shop-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Variety, flavour, or nutrient..."
                className="w-full bg-surface border border-line rounded-lg px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:border-forest"
              />
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                Buyer Use-Case
              </p>
              <div className="flex flex-wrap gap-2">
                {BUYER_FILTERS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setBuyerFilter(f)}
                    className={`min-h-[40px] px-3.5 py-2 text-xs font-semibold rounded-lg border ${
                      buyerFilter === f
                        ? 'bg-forest text-white border-forest'
                        : 'bg-surface text-ink border-line'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                Flavour Profile
              </p>
              <div className="flex flex-wrap gap-2">
                {FLAVOUR_FILTERS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFlavourFilter(f)}
                    className={`min-h-[40px] px-3.5 py-2 text-xs font-semibold rounded-lg border ${
                      flavourFilter === f
                        ? 'bg-forest text-white border-forest'
                        : 'bg-surface text-ink border-line'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                Price ({globalPack})
              </p>
              <div className="grid grid-cols-2 gap-2">
                {PRICE_BANDS.map((b) => (
                  <button
                    key={b.value}
                    type="button"
                    onClick={() => setPriceBand(b.value)}
                    className={`min-h-[40px] px-3 py-2 text-xs font-semibold rounded-lg border ${
                      priceBand === b.value
                        ? 'bg-forest text-white border-forest'
                        : 'bg-surface text-ink border-line'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="px-5 py-4 bg-surface border-t border-line flex items-center gap-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={resetAllFilters}
              className="px-4 min-h-[44px] rounded-lg border border-line bg-paper text-xs font-semibold text-ink"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="flex-1 min-h-[44px] rounded-lg bg-terracotta text-white text-sm font-semibold tabular-nums"
            >
              Show {filtered.length} {filtered.length === 1 ? 'Variety' : 'Varieties'}
            </button>
          </div>
        </div>
      </div>
      )}
      <QuickViewModal
        product={quickViewProduct}
        initialPack={globalPack}
        onClose={() => setQuickViewProduct(null)}
      />

      <CompareTray onOpenModal={() => setCompareOpen(true)} />
      <CompareModal open={compareOpen} onClose={() => setCompareOpen(false)} />
    </div>
  );
}
