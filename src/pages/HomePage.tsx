import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, ChevronDown, ShoppingBag, Star } from '../components/icons/FarmIcons';
import { ProductCard } from '../components/ProductCard';
import { useCatalog } from '../context/CatalogContext';
import { useCart } from '../context/CartContext';
import { useReviews } from '../context/ReviewsContext';
import {
  BuyerFocus,
  FlavourProfile,
  formatINR,
} from '../data/products';
import { FREE_DELIVERY_THRESHOLD_INR, STANDARD_DELIVERY_FEE_INR } from '../lib/pricing';
import { BRAND_PROMISES } from '../data/policies';
import { FarmGallery } from '../components/FarmGallery';
import { PhotoView } from '../components/PhotoView';
import { HeroSection } from '../components/HeroSection';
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
    subtitle: 'Sunflower and broccoli for smoothies, wheatgrass for juicing.',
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
    pairings: 'Tuck sunflower shoots into a paneer sandwich for crunch. Try red amaranth over a bowl of curd rice.',
    image: '/images/sunflower.webp',
    to: '/shop?flavour=Mild+%26+Nutty',
  },
  {
    title: 'Peppery & Sharp',
    varieties: 'Crimson Radish, Indian Mustard, Methi',
    pairings: 'Scatter mustard greens over dal just before serving, or finish a plate of dahi bara with radish shoots.',
    image: '/images/radish.webp',
    to: '/shop?flavour=Peppery+%26+Sharp',
  },
  {
    title: 'Sweet & Fresh',
    varieties: 'Pea Shoots, Wheatgrass',
    pairings: 'Fold pea shoots into fried rice after you turn off the heat. For a fresh green juice, choose wheatgrass.',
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
    a: `There is no minimum order. You can order single 100 g trial punnets for home kitchens or 500 g / 1 kg packs for gyms and restaurants. Chilled delivery costs ${formatINR(STANDARD_DELIVERY_FEE_INR)} and is free from ${formatINR(FREE_DELIVERY_THRESHOLD_INR)} after discounts.`,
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
  const { featuredHomeReviews } = useReviews();

  const [activeFilterIndex, setActiveFilterIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [flavourIndex, setFlavourIndex] = useState(0);
  const pairing = FLAVOUR_PAIRINGS[flavourIndex];
  const location = useLocation();
  useEffect(() => {
    if (location.hash) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
    }
  }, [location.hash, location.key]);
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

  const handleAddStarterBox = (items: Array<{ productId: string; qty: number }>) => {
    items.forEach((item) => {
      addItem(item.productId, '500g', item.qty);
    });
    openDrawer();
  };

  return (
    <div>
      {/* 1. Full-bleed green hero with a seamless image fade */}
      <HeroSection headline={settings.heroHeadline} subtext={settings.heroSubtext} />

      <section className="border-b border-line bg-paper py-10 sm:py-14">
        <WmContainer>
          <div id="harvest-grid" className="scroll-mt-44">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
              <div>
                <h2 className="text-3xl sm:text-4xl font-semibold text-ink">
                  Shop microgreens
                </h2>
                <p className="mt-2 text-sm text-muted">
                  Choose a 100 g punnet, a 500 g pack or a 1 kg tray.
                </p>
              </div>

              <Link
                to="/shop"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:underline underline-offset-4 shrink-0"
              >
                <span>View full catalogue</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            {/* Filter Pills — touch-scrollable on mobile */}
            <div
              className="flex items-center gap-2 overflow-x-auto pb-3 mb-7 snap-x snap-mandatory"
              role="group"
              aria-label="Filter micro-greens"
            >
              {GRID_FILTERS.map((f, idx) => {
                const active = idx === activeFilterIndex;
                return (
                  <button
                    key={f.label}
                    type="button"
                    aria-pressed={active}
                    onClick={() => { setActiveFilterIndex(idx); setExpanded(false); }}
                    className={`snap-start shrink-0 min-h-[44px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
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

            <div id="varieties" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredProducts.slice(0, expanded ? undefined : 4).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            {filteredProducts.length === 0 && (
              <p role="status" className="text-muted">No varieties available in this selection.</p>
            )}
            {filteredProducts.length > 4 && (
              <div className="mt-7 text-center">
                <button type="button" aria-expanded={expanded} aria-controls="varieties"
                  className="min-h-11 px-5 rounded-lg border border-forest text-forest font-semibold text-sm hover:bg-forest-soft cursor-pointer"
                  onClick={() => {
                    if (expanded) document.getElementById('harvest-grid')?.scrollIntoView();
                    setExpanded(!expanded);
                  }}>
                  {expanded ? 'Show fewer varieties' : `Show all ${filteredProducts.length} varieties`}
                </button>
              </div>
            )}
          </div>
        </WmContainer>
      </section>

      {/* Starter boxes */}
      <WmSection className="border-b border-line bg-stone/60">
        <WmContainer>
          <div id="starter-boxes" className="scroll-mt-44">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <h2 className="text-3xl sm:text-4xl font-semibold text-ink">
                  Starter boxes
                </h2>
                <p className="mt-2 text-sm sm:text-base text-muted">
                  Three varieties per box, each in a separate 500 g pack.
                </p>
              </div>

              <Link
                to="/gyms-and-kitchens"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:underline underline-offset-4 shrink-0"
              >
                <span>Plan a weekly bulk order</span>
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

                const available = resolved.length === box.items.length &&
                  resolved.every(({ product }) => product.inStock !== false);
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
                            {available ? formatINR(boxTotal) : 'Unavailable'}
                          </span>
                          {available && savedINR > 0 && (
                            <span className="ml-2 text-xs font-semibold text-forest tabular-nums">
                              Save {formatINR(savedINR)} vs 100 g packs
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!available}
                        onClick={() => handleAddStarterBox(box.items)}
                        className="disabled:opacity-60 disabled:cursor-not-allowed w-full inline-flex items-center justify-center gap-2 bg-terracotta hover:bg-terracotta-hover text-white font-semibold text-sm px-5 min-h-[44px] rounded-lg transition-colors cursor-pointer active:scale-[0.98]"
                      >
                        <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                        <span>{available ? 'Add 1.5 kg box to bag' : 'Out of stock'}</span>
                      </button>
                    </div>
                  </WmSurface>
                );
              })}
            </div>
          </div>
        </WmContainer>
      </WmSection>

      <WmSection className="border-b border-line bg-paper">
        <WmContainer>
          <div id="flavour-guide" className="scroll-mt-44 grid gap-7 md:grid-cols-2 md:gap-12 lg:gap-16 items-center">
            <img src={pairing.image} alt={pairing.varieties.split(',')[0] + ' microgreens'}
              className="w-full aspect-[16/10] rounded-xl object-cover" loading="lazy" />
            <div>
              <h2 className="text-3xl sm:text-4xl font-semibold text-ink">Choose by flavour</h2>
              <div role="group" aria-label="Choose a flavour" className="grid grid-cols-3 gap-2 min-[390px]:flex min-[390px]:gap-x-3 lg:gap-x-7 mt-5 border-b border-line">
                {FLAVOUR_PAIRINGS.map((item, index) => (
                  <button type="button" key={item.title} aria-pressed={index === flavourIndex}
                    onClick={() => setFlavourIndex(index)}
                    className="min-h-11 py-2 border-b-2 border-transparent text-sm font-semibold text-muted cursor-pointer hover:text-forest aria-pressed:border-forest aria-pressed:text-forest">
                    {item.title}
                  </button>
                ))}
              </div>
              <div aria-live="polite" aria-atomic="true" className="mt-6">
                <h3 className="text-lg font-semibold text-ink">{pairing.varieties}</h3>
                <p className="mt-2 leading-relaxed text-muted max-w-md">{pairing.pairings}</p>
                <Link to={pairing.to} className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-terracotta hover:underline">
                  Shop {pairing.title.toLowerCase()} greens <ArrowRight className="size-4" />
                </Link>
              </div>
            </div>
          </div>
        </WmContainer>
      </WmSection>

      <section id="farm-gallery" className="scroll-mt-44 border-b border-line bg-stone/60 py-12 sm:py-16">
        <WmContainer className="grid items-center gap-7 md:grid-cols-2 md:gap-12 lg:gap-16">
          <div>
            <h2 className="text-3xl sm:text-4xl font-semibold text-ink">How we grow in Bhubaneswar</h2>
            <p className="mt-5 text-muted leading-relaxed">
              We grow our shoots indoors in coco peat with filtered water.
              Depending on the variety, the first leaves are ready to cut in 5–12 days.
            </p>
            <p className="mt-3 text-muted leading-relaxed">
              At 5:00 AM we cut the shoots above the roots, pack them dry and mark the harvest date.
              We chill the packs before dispatch.
            </p>
            <div className="mt-5 flex flex-wrap gap-x-6 text-sm font-semibold text-forest">
              <Link className="inline-flex items-center gap-2 min-h-11 hover:underline" to="/how-it-works">
                See how we pack and deliver <ArrowRight className="size-4" />
              </Link>
              <Link className="inline-flex items-center min-h-11 hover:underline" to="/about">Meet the team</Link>
              <Link className="inline-flex items-center min-h-11 hover:underline" to="/policies#replacement">Freshness policy</Link>
            </div>
          </div>
          <FarmGallery />
        </WmContainer>
      </section>

      {/* Featured reviews */}
      <section className="border-b border-line bg-paper py-10 sm:py-14">
        <WmContainer>
          {featuredHomeReviews.length === 0 ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-ink">Have you tried our microgreens?</h2>
                <p className="mt-1.5 text-sm text-muted">
                  Choose the variety you tried to share a tasting note and photo.
                </p>
              </div>
              <Link to="/shop" className="inline-flex items-center gap-2 text-sm font-semibold text-forest min-h-11 hover:underline">
                Share a review <ArrowRight className="size-4" />
              </Link>
            </div>
          ) : (
            <div>
              <h2 className="mb-8 text-3xl sm:text-4xl font-semibold text-ink">Customer reviews</h2>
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
                        <PhotoView compact
                          src={review.photoUrl}
                          alt={`Review photo by ${review.authorName}`}
                          className="mt-4 w-24 h-24 rounded-lg object-cover border border-line bg-stone"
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
                      <p className="mt-1 text-xs text-muted">
                        {review.accountKind === 'business' ? 'Business' : 'Home'} review
                      </p>
                    </div>
                  </WmSurface>
                ))}
              </div>
            </div>
          )}
        </WmContainer>
      </section>

      {/* Storage and delivery questions */}
      <WmSection className="bg-stone/50">
        <WmContainer className="max-w-4xl">
          <div id="faq" className="scroll-mt-44 mb-8">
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
                  <div aria-hidden={!isOpen}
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
