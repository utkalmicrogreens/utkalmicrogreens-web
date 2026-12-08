import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Leaf,
  MapPin,
  Package,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import {
  ColdChainBoxIcon,
  FreshnessAssuredIcon,
  HarvestCutIcon,
  UtkalHeritageStamp,
  ZeroPesticideLeafIcon,
} from '../components/icons/UtkalIcons';
import { useCatalog } from '../context/CatalogContext';
import { useCart } from '../context/CartContext';
import { useLocationPin } from '../context/LocationContext';
import { useReviews } from '../context/ReviewsContext';
import {
  BuyerFocus,
  FlavourProfile,
  formatINR,
} from '../data/products';
import { BRAND_PROMISES } from '../data/policies';
import { ProductCard } from '../components/ProductCard';
import { HomeCarousel } from '../components/HomeCarousel';
import { usePageMeta } from '../hooks/usePageMeta';
import {
  WmContainer,
  WmSection,
  WmSurface,
} from '../components/ui/WatermelonContainer';

type GridFilter =
  | { kind: 'all'; label: string }
  | { kind: 'buyer'; value: BuyerFocus; label: string }
  | { kind: 'flavour'; value: FlavourProfile; label: string };

const GRID_FILTERS: GridFilter[] = [
  { kind: 'all', label: 'All Varieties' },
  { kind: 'buyer', value: 'Gyms & Smoothies', label: 'Gyms & Smoothies' },
  { kind: 'buyer', value: 'Cafés & Plating', label: 'Cafés & Plating' },
  { kind: 'buyer', value: 'Indian Kitchens', label: 'Indian Kitchens' },
  { kind: 'flavour', value: 'Mild & Nutty', label: 'Mild & Nutty' },
  { kind: 'flavour', value: 'Peppery & Sharp', label: 'Peppery & Sharp' },
  { kind: 'flavour', value: 'Sweet & Fresh', label: 'Sweet & Fresh' },
];

const STARTER_BOXES = [
  {
    id: 'smoothie-gym-box',
    title: 'Daily Smoothie & Gym Box',
    subtitle: 'High-yield nutrition for shakes, recovery shots, and macro bowls.',
    badge: 'Most Popular',
    items: [
      { productId: 'broccoli', qty: 1 },
      { productId: 'sunflower', qty: 1 },
      { productId: 'wheatgrass', qty: 1 },
    ],
  },
  {
    id: 'cafe-garnish-box',
    title: 'Café & Salad Garnish Box',
    subtitle: 'Crisp colour and fresh bite for avocado toast, wraps, and salads.',
    badge: "Chef's Pick",
    items: [
      { productId: 'radish', qty: 1 },
      { productId: 'pea-shoots', qty: 1 },
      { productId: 'amaranth', qty: 1 },
    ],
  },
  {
    id: 'indian-kitchen-box',
    title: 'Indian Kitchen Aroma Box',
    subtitle: 'Sharp mustard and tender methi shoots for dals, grills, and chaat.',
    badge: 'Kitchen Essential',
    items: [
      { productId: 'mustard', qty: 1 },
      { productId: 'methi', qty: 1 },
      { productId: 'radish', qty: 1 },
    ],
  },
];

const FLAVOUR_PAIRINGS: Array<{
  title: FlavourProfile;
  varieties: string;
  pairings: string;
  image: string;
  to: string;
}> = [
  {
    title: 'Mild & Nutty',
    varieties: 'Sunflower, Broccoli, Red Amaranth',
    pairings: 'Blends smoothly into whey shakes, grain bowls, sandwiches, and hummus platters.',
    image: '/images/sunflower.webp',
    to: '/shop?flavour=Mild+%26+Nutty',
  },
  {
    title: 'Peppery & Sharp',
    varieties: 'Crimson Radish, Indian Mustard, Methi',
    pairings: 'Cuts through rich dals, tandoor platters, avocado toast, and street-style chaat.',
    image: '/images/radish.webp',
    to: '/shop?flavour=Peppery+%26+Sharp',
  },
  {
    title: 'Sweet & Fresh',
    varieties: 'Pea Shoots, Wheatgrass',
    pairings: 'Ideal for 30 ml morning wellness shots, cold salads, ramen, and wok stir-fries.',
    image: '/images/pea-shoots.webp',
    to: '/shop?flavour=Sweet+%26+Fresh',
  },
];

const FAQS = [
  {
    q: 'How long do Utkal Microgreens stay fresh after delivery?',
    a: 'Most varieties stay crisp for 6 to 10 days when refrigerated at 2°C–4°C inside our breathable punnets. Keep them dry in the fridge until just before serving.',
  },
  {
    q: 'Do I need to rinse the microgreens before eating or plating?',
    a: BRAND_PROMISES.preparationGuidance,
  },
  {
    q: 'How do they stay fresh during Indian summer heat?',
    a: 'Every order is pre-cooled immediately after our 5:00 AM harvest cut and dispatched in insulated cold-chain liners with gel packs to hold 2°C–4°C in transit.',
  },
  {
    q: 'Is there a minimum order value, or can home buyers order 100 g packs?',
    a: 'There is no minimum order. You can order single 100 g trial punnets for home kitchens or 500 g / 1 kg packs for gyms and restaurants. Orders above ₹999 qualify for free chilled delivery.',
  },
  {
    q: 'What if a pack arrives wilted or damaged in transit?',
    a: BRAND_PROMISES.replacementSummary,
  },
];

export function HomePage() {
  const { products, settings } = useCatalog();
  const { addItem, openDrawer } = useCart();

  usePageMeta({
    title: 'Fresh Microgreens in Bhubaneswar & Pan-India | Utkal Microgreens',
    description:
      'Order fresh cut-to-order microgreens from Utkal Microgreens in Bhubaneswar, Odisha. Chilled 2°C–4°C delivery in 100 g, 500 g, and 1 kg packs for homes, gyms, cafés, and kitchens.',
    canonicalPath: '/',
  });
  const { pinCode: savedPin, deliveryInfo, updatePinCode } = useLocationPin();
  const { featuredHomeReviews } = useReviews();

  const [activeFilterIndex, setActiveFilterIndex] = useState(0);
  const [pinInput, setPinInput] = useState(savedPin);
  const [pinResult, setPinResult] = useState<{ ok: boolean; message: string } | null>(
    deliveryInfo
  );
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const activeProducts = useMemo(
    () => products.filter((p) => p.inStock !== false),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const filter = GRID_FILTERS[activeFilterIndex];
    if (!filter || filter.kind === 'all') return activeProducts;
    if (filter.kind === 'buyer') {
      return activeProducts.filter((p) => p.buyerFocus.includes(filter.value));
    }
    return activeProducts.filter((p) => p.flavour === filter.value);
  }, [activeProducts, activeFilterIndex]);

  const handlePinCheck = (e: React.FormEvent) => {
    e.preventDefault();
    setPinResult(updatePinCode(pinInput));
  };

  const handleAddStarterBox = (items: Array<{ productId: string; qty: number }>) => {
    items.forEach((item) => {
      addItem(item.productId, '500g', item.qty);
    });
    openDrawer();
  };

  return (
    <div>
      {/* 1. Daylight Editorial E-Commerce Hero */}
      <section className="bg-paper border-b border-line py-10 sm:py-14 lg:py-16">
        <WmContainer className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-forest-soft border border-forest/15 text-forest text-xs font-semibold">
              <Leaf className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Grown in Odisha · Dispatched Chilled Across India</span>
            </div>

            <h1 className="mt-5 text-3xl sm:text-4xl lg:text-[44px] font-semibold leading-[1.14] text-ink">
              {settings.heroHeadline}
            </h1>

            <p className="mt-4 text-base sm:text-[17px] text-muted max-w-xl leading-relaxed">
              {settings.heroSubtext}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <a
                href="#harvest-grid"
                className="inline-flex items-center justify-center gap-2 bg-terracotta hover:bg-terracotta-hover text-white font-semibold text-sm sm:text-base px-6 min-h-[48px] rounded-lg transition-colors active:scale-[0.98]"
              >
                <span>Shop Today&apos;s Harvest</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>

              <a
                href="#starter-boxes"
                className="inline-flex items-center justify-center gap-2 border border-forest text-forest hover:bg-forest hover:text-white font-semibold text-sm sm:text-base px-5 min-h-[48px] rounded-lg transition-colors"
              >
                <span>Explore Starter Boxes</span>
              </a>
            </div>

            {/* Friction-Remover Microcopy */}
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                <span>No login needed to add to cart</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                <span>0% GST on fresh produce</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                <span>100 g to 1 kg packs</span>
              </span>
            </div>

            {/* Inline PIN-Code Chilled Delivery Checker */}
            <div className="mt-7 pt-6 border-t border-line max-w-md">
              <label
                htmlFor="hero-pin"
                className="block text-xs font-semibold text-ink mb-2"
              >
                Check chilled delivery speed to your PIN code
              </label>
              <form onSubmit={handlePinCheck} className="flex gap-2">
                <div className="relative flex-1">
                  <MapPin
                    className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="hero-pin"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={pinInput}
                    onChange={(e) => {
                      setPinInput(e.target.value.replace(/\D/g, ''));
                      if (pinResult) setPinResult(null);
                    }}
                    placeholder="Enter 6-digit PIN (e.g. 751024)"
                    className="w-full bg-surface border border-line rounded-lg pl-9 pr-3 py-2.5 text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:border-forest tabular-nums"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-lg bg-forest hover:bg-forest-dark text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer shrink-0"
                >
                  Check
                </button>
              </form>

              {pinResult && (
                <p
                  className={`mt-2.5 text-xs font-medium flex items-start gap-1.5 ${
                    pinResult.ok ? 'text-forest' : 'text-terracotta'
                  }`}
                >
                  {pinResult.ok ? (
                    <Truck className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <MapPin className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <span>{pinResult.message}</span>
                </p>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <HomeCarousel />
          </div>
        </WmContainer>
      </section>

      {/* 2. 4-Point Trust & Cold-Chain Strip (Custom Duotone SVGs) */}
      <section className="bg-stone border-b border-line py-7">
        <WmContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="flex items-start gap-3.5">
            <HarvestCutIcon className="w-10 h-10 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-ink">Cut to Order</p>
              <p className="text-xs text-muted mt-0.5">
                Harvested 5–12 days from seed, never warehouse-stored.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <ColdChainBoxIcon className="w-10 h-10 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-ink">2°C–4°C Cold Packed</p>
              <p className="text-xs text-muted mt-0.5">
                Breathable dry punnets engineered for 6–10 day shelf life.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <ZeroPesticideLeafIcon className="w-10 h-10 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-ink">Zero Pesticides</p>
              <p className="text-xs text-muted mt-0.5">
                Food-grade coco-peat trays irrigated with RO water.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <FreshnessAssuredIcon className="w-10 h-10 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-ink">Freshness Guarantee</p>
              <p className="text-xs text-muted mt-0.5">
                Instant replacement or refund if any tray arrives wilted.
              </p>
            </div>
          </div>
        </WmContainer>
      </section>

      {/* 3. Interactive Best-Sellers Shop Grid */}
      <WmSection className="border-b border-line bg-paper">
        <WmContainer>
          <div id="harvest-grid" className="scroll-mt-28">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-forest mb-1.5">
                  Fresh Harvest Catalog
                </p>
                <h2 className="text-3xl sm:text-4xl font-semibold text-ink">
                  Shop Micro-Greens
                </h2>
                <p className="mt-2 text-sm sm:text-base text-muted max-w-xl">
                  Pick a pack size (100 g trial, 500 g kitchen pack, or 1 kg bulk tray) and
                  add directly to your bag.
                </p>
              </div>

              <Link
                to="/shop"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:underline underline-offset-4 shrink-0"
              >
                <span>Open full catalog with search</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            {/* Filter Pills — touch-scrollable on mobile */}
            <div
              className="flex items-center gap-2 overflow-x-auto pb-3 mb-7 snap-x snap-mandatory"
              role="tablist"
              aria-label="Filter micro-greens"
            >
              {GRID_FILTERS.map((f, idx) => {
                const active = idx === activeFilterIndex;
                return (
                  <button
                    key={f.label}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveFilterIndex(idx)}
                    className={`snap-start shrink-0 min-h-[40px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-forest text-white border-forest'
                        : 'bg-surface text-ink border-line hover:border-forest'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </WmContainer>
      </WmSection>

      {/* 4. Curated Starter Boxes */}
      <WmSection className="border-b border-line bg-stone/60">
        <WmContainer>
          <div id="starter-boxes" className="scroll-mt-28">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-forest mb-1.5">
                  Ready-to-Order Bundles
                </p>
                <h2 className="text-3xl sm:text-4xl font-semibold text-ink">
                  Curated Starter Boxes
                </h2>
                <p className="mt-2 text-sm sm:text-base text-muted max-w-xl">
                  Not sure where to start? Pick a 1.5 kg multi-variety box (3 × 500 g packs)
                  built for your kitchen or fitness counter.
                </p>
              </div>

              <Link
                to="/gyms-and-kitchens"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:underline underline-offset-4 shrink-0"
              >
                <span>Need larger weekly B2B volumes?</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {STARTER_BOXES.map((box) => {
                const resolved = box.items
                  .map((i) => ({
                    qty: i.qty,
                    product: products.find((p) => p.id === i.productId),
                  }))
                  .filter(
                    (x): x is { qty: number; product: NonNullable<typeof x.product> } =>
                      Boolean(x.product)
                  );

                const boxTotal = resolved.reduce(
                  (sum, x) => sum + x.product.prices['500g'] * x.qty,
                  0
                );
                const equivalent100gTotal = resolved.reduce(
                  (sum, x) => sum + x.product.prices['100g'] * 5 * x.qty,
                  0
                );
                const savedINR = Math.max(0, equivalent100gTotal - boxTotal);

                return (
                  <WmSurface
                    key={box.id}
                    className="p-6 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-haldi bg-haldi-soft px-2.5 py-1 rounded-md">
                          <Package className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{box.badge}</span>
                        </span>
                        <span className="text-xs font-semibold text-forest tabular-nums">
                          1.5 kg total
                        </span>
                      </div>

                      <h3 className="text-xl font-semibold text-ink">{box.title}</h3>
                      <p className="mt-1.5 text-sm text-muted leading-relaxed">
                        {box.subtitle}
                      </p>

                      {/* Included varieties */}
                      <ul className="mt-5 space-y-2.5 border-t border-b border-line py-4">
                        {resolved.map(({ product }) => (
                          <li
                            key={product.id}
                            className="flex items-center justify-between gap-3 text-sm"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={product.image}
                                alt={product.name}
                                className="w-9 h-9 rounded-md object-cover border border-line shrink-0"
                                loading="lazy"
                              />
                              <span className="font-medium text-ink truncate">
                                {product.name}
                              </span>
                            </div>
                            <span className="text-xs text-muted tabular-nums shrink-0">
                              500 g · {formatINR(product.prices['500g'])}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-5">
                      <div className="flex items-baseline justify-between gap-2 mb-4">
                        <div>
                          <span className="text-2xl font-semibold text-ink tabular-nums">
                            {formatINR(boxTotal)}
                          </span>
                          {savedINR > 0 && (
                            <span className="ml-2 text-xs font-semibold text-forest tabular-nums">
                              Save {formatINR(savedINR)} vs 100 g packs
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleAddStarterBox(box.items)}
                        className="w-full inline-flex items-center justify-center gap-2 bg-terracotta hover:bg-terracotta-hover text-white font-semibold text-sm px-5 min-h-[44px] rounded-lg transition-colors cursor-pointer active:scale-[0.98]"
                      >
                        <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                        <span>Add Box to Bag</span>
                      </button>
                    </div>
                  </WmSurface>
                );
              })}
            </div>
          </div>
        </WmContainer>
      </WmSection>

      {/* 5. Shop by Flavour & Culinary Pairing */}
      <WmSection className="border-b border-line bg-paper">
        <WmContainer>
          <div className="mb-10">
            <p className="text-xs font-semibold uppercase tracking-wider text-forest mb-1.5">
              Taste Guide
            </p>
            <h2 className="text-3xl sm:text-4xl font-semibold text-ink">
              Shop by Flavour Profile
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {FLAVOUR_PAIRINGS.map((item) => (
              <Link
                key={item.title}
                to={item.to}
                className="group bg-surface border border-line rounded-xl overflow-hidden flex flex-col hover:border-forest/50 transition-all shadow-[0_1px_3px_rgba(26,31,28,0.04)] hover:shadow-[0_8px_24px_rgba(26,31,28,0.07)]"
              >
                <div className="aspect-[16/10] overflow-hidden bg-stone">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div className="p-5 flex flex-col flex-1">
                  <h3 className="text-lg font-semibold text-ink group-hover:text-forest transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-xs font-semibold text-forest mt-1">
                    {item.varieties}
                  </p>
                  <p className="mt-2.5 text-sm text-muted leading-relaxed flex-1">
                    {item.pairings}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta">
                    <span>Browse {item.title.toLowerCase()}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </WmContainer>
      </WmSection>

      {/* 6. Transparent Farm-to-Door Proof & Commercial Supply */}
      <WmSection className="border-b border-line bg-stone/60">
        <WmContainer>
          <WmSurface className="p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5">
              <div className="flex items-center justify-between gap-4 mb-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-forest">
                  Why Utkal Greens
                </p>
                <UtkalHeritageStamp className="hidden sm:block w-16 h-16 shrink-0" />
              </div>
              <h2 className="text-3xl sm:text-4xl font-semibold text-ink">
                Grown with clinical hygiene. Priced for daily kitchens.
              </h2>
              <p className="mt-4 text-sm sm:text-base text-muted leading-relaxed">
                Whether you&apos;re ordering a single 100 g punnet for home smoothies or
                20 kg weekly for a gym or restaurant chain, every batch is cut dry,
                date-stamped, and pre-cooled before leaving our Odisha racks.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to="/gyms-and-kitchens"
                  className="inline-flex items-center gap-2 bg-forest hover:bg-forest-dark text-white font-semibold text-sm px-5 min-h-[44px] rounded-lg transition-colors"
                >
                  <span>Plan Weekly B2B Supply</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/how-it-works"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-forest px-3 py-2"
                >
                  <span>See harvest process</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-xl bg-paper border border-line">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Growing Medium
                </p>
                <p className="mt-1.5 text-lg font-semibold text-ink">
                  Washed Coco-Peat & RO Water
                </p>
                <p className="mt-1.5 text-xs text-muted leading-relaxed">
                  Zero soil-borne grit or chemical sprays. Store dry and rinse
                  gently right before serving.
                </p>
              </div>

              <div className="p-5 rounded-xl bg-paper border border-line">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Harvest Timing
                </p>
                <p className="mt-1.5 text-lg font-semibold text-ink">
                  5:00 AM Cut, Same-Day Dispatch
                </p>
                <p className="mt-1.5 text-xs text-muted leading-relaxed">
                  Cut above the root line while turgor pressure is highest for crisp
                  leaves.
                </p>
              </div>

              <div className="p-5 rounded-xl bg-paper border border-line">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Packaging Spec
                </p>
                <p className="mt-1.5 text-lg font-semibold text-ink">
                  Vented Dry Punnets (2°C–4°C)
                </p>
                <p className="mt-1.5 text-xs text-muted leading-relaxed">
                  Eliminates condensation so delicate radish and amaranth leaves stay
                  fresh 6–10 days.
                </p>
              </div>

              <div className="p-5 rounded-xl bg-paper border border-line">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Commercial Billing
                </p>
                <p className="mt-1.5 text-lg font-semibold text-ink">
                  0% GST · Batch-Dated Invoices
                </p>
                <p className="mt-1.5 text-xs text-muted leading-relaxed">
                  GSTIN-ready invoicing and scheduled weekly or twice-weekly standing
                  orders.
                </p>
              </div>
            </div>
          </WmSurface>
        </WmContainer>
      </WmSection>

      {/* 7. Admin-Curated Verified Buyer Reviews */}
      <WmSection className="border-b border-line bg-paper">
        <WmContainer>
          <div className="mb-10">
            <p className="text-xs font-semibold uppercase tracking-wider text-forest mb-1.5">
              Verified Customers
            </p>
            <h2 className="text-3xl sm:text-4xl font-semibold text-ink">
              Trusted by kitchens, gyms, and home buyers
            </h2>
          </div>

          {featuredHomeReviews.length === 0 ? (
            <WmSurface className="p-6 sm:p-8 text-center max-w-2xl">
              <p className="font-semibold text-ink text-base">
                Be the first to review today&apos;s harvest
              </p>
              <p className="mt-1.5 text-sm text-muted leading-relaxed">
                We only publish reviews from real Utkal Microgreens customers.
                Tried a punnet? Open any variety page to share your tasting note
                and photo.
              </p>
              <Link
                to="/shop"
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-forest hover:text-forest-dark"
              >
                <span>Browse varieties &amp; share a review</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </WmSurface>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredHomeReviews.slice(0, 6).map((review) => (
                <WmSurface key={review.id} className="p-6 flex flex-col justify-between">
                  <div>
                    <div
                      className="flex items-center gap-0.5 text-haldi mb-4"
                      aria-label={`${review.rating} out of 5 stars`}
                    >
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`w-4 h-4 ${
                            idx < review.rating
                              ? 'fill-haldi text-haldi'
                              : 'text-line'
                          }`}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    {review.title && (
                      <p className="font-bold text-sm text-ink mb-1.5">
                        {review.title}
                      </p>
                    )}
                    <p className="text-sm text-ink leading-relaxed">
                      &ldquo;{review.comment}&rdquo;
                    </p>
                    {review.photoUrl && (
                      <img
                        src={review.photoUrl}
                        alt={`Review photo by ${review.authorName}`}
                        className="mt-4 w-24 h-24 rounded-lg object-cover border border-line bg-stone"
                        loading="lazy"
                      />
                    )}
                  </div>

                  <div className="mt-6 pt-4 border-t border-line">
                    <p className="text-sm font-semibold text-ink">
                      {review.authorName}
                    </p>
                    {review.authorCity && (
                      <p className="text-xs text-muted mt-0.5">
                        {review.authorCity}
                      </p>
                    )}
                    <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-forest bg-forest-soft px-2 py-0.5 rounded">
                      <Check className="w-3 h-3" aria-hidden="true" />
                      <span>
                        {review.accountKind === 'business'
                          ? 'Verified B2B Buyer'
                          : 'Verified Home Buyer'}
                      </span>
                    </span>
                  </div>
                </WmSurface>
              ))}
            </div>
          )}
        </WmContainer>
      </WmSection>

      {/* 8. Quick FAQ Accordion */}
      <WmSection className="bg-stone/50">
        <WmContainer className="max-w-4xl">
          <div className="mb-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-forest mb-1.5">
              Common Questions
            </p>
            <h2 className="text-3xl sm:text-4xl font-semibold text-ink">
              Freshness, storage &amp; delivery
            </h2>
          </div>

          <WmSurface className="divide-y divide-line overflow-hidden">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-5 sm:px-6 py-4.5 flex items-center justify-between gap-4 text-left hover:bg-paper/60 transition-colors cursor-pointer"
                  >
                    <span className="text-sm sm:text-base font-semibold text-ink">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-muted shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-forest' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  <div
                    className={`grid transition-[grid-template-rows] duration-200 ease-out ${
                      isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p className="px-5 sm:px-6 pb-5 text-sm text-muted leading-relaxed">
                        {item.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </WmSurface>
        </WmContainer>
      </WmSection>
    </div>
  );
}
