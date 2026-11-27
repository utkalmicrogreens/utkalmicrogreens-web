import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  Eye,
  Heart,
  Minus,
  Plus,
  Scale,
  ShoppingBag,
  Star,
  ThermometerSnowflake,
  Truck,
} from 'lucide-react';
import { formatINR, MicrogreenProduct, PackSize } from '../data/products';
import { useCart } from '../context/CartContext';
import { useShopPreferences } from '../context/ShopPreferencesContext';
import { useLocationPin } from '../context/LocationContext';
import { useReviews } from '../context/ReviewsContext';
import { useToast } from '../context/ToastContext';
import { ProductArtwork } from './ProductArtwork';
import { WmCard } from './ui/WatermelonContainer';

interface ProductCardProps {
  product: MicrogreenProduct;
  defaultPack?: PackSize;
  layout?: 'grid' | 'list';
  onQuickView?: (product: MicrogreenProduct) => void;
  showCompare?: boolean;
}

const PACKS: PackSize[] = ['100g', '500g', '1kg'];

const MERCH_BADGES: Record<string, string> = {
  sunflower: 'Best Seller',
  broccoli: 'High Nutrition',
  radish: "Chef's Pick",
  'pea-shoots': 'Most Reordered',
  mustard: 'Kitchen Staple',
  amaranth: 'Fine Plating',
  methi: 'Aromatic',
  wheatgrass: 'Juice Bar Pick',
};

function getProductBadge(id: string): string | undefined {
  return MERCH_BADGES[id];
}

function getEquivalentMrp(product: MicrogreenProduct, pack: PackSize): number {
  if (pack === '100g') return product.prices['100g'];
  return product.prices['100g'] * (pack === '500g' ? 5 : 10);
}

function getSavingsPercent(product: MicrogreenProduct, pack: PackSize): number {
  if (pack === '100g') return 0;
  const equivalent = getEquivalentMrp(product, pack);
  if (equivalent <= 0) return 0;
  return Math.max(0, Math.round(((equivalent - product.prices[pack]) / equivalent) * 100));
}

function getPer100gPrice(product: MicrogreenProduct, pack: PackSize): number {
  const divisor = pack === '100g' ? 1 : pack === '500g' ? 5 : 10;
  return Math.round(product.prices[pack] / divisor);
}

export function ProductCard({
  product,
  defaultPack = '500g',
  layout = 'grid',
  onQuickView,
  showCompare = false,
}: ProductCardProps) {
  const { addItem, updateQuantity, getItemQuantity, openDrawer } = useCart();
  const { isWishlisted, toggleWishlist, isComparing, toggleCompare } =
    useShopPreferences();
  const { deliveryInfo } = useLocationPin();
  const { getProductRating } = useReviews();
  const { showToast } = useToast();

  const [pack, setPack] = useState<PackSize>(defaultPack);

  useEffect(() => {
    setPack(defaultPack);
  }, [defaultPack]);

  const inCartQty = getItemQuantity(product.id, pack);
  const equivalentMrp = getEquivalentMrp(product, pack);
  const savingsPct = getSavingsPercent(product, pack);
  const per100g = getPer100gPrice(product, pack);
  const saved = isWishlisted(product.id);
  const comparing = isComparing(product.id);
  const badge = getProductBadge(product.id);
  const liveRating = getProductRating(product.id);
  const hoverGalleryImage = product.gallery?.find(
    (img) => img && img !== product.image
  );

  const etaLine = deliveryInfo?.ok
    ? `Arrives ${deliveryInfo.etaShort} · Cold Pack`
    : 'Cut Tomorrow 5 AM · 2°C–4°C Pack';

  const handleToggleWishlist = () => {
    toggleWishlist(product.id);
    showToast(
      saved ? `Removed ${product.name} from saved` : `Saved ${product.name} to wishlist`
    );
  };

  const handleAddToBag = () => {
    addItem(product.id, pack, 1);
    showToast(`Added ${product.name} (${pack}) to bag`, {
      actionLabel: 'View Bag',
      onAction: openDrawer,
    });
  };

  if (layout === 'list') {
    return (
      <WmCard className="overflow-hidden flex flex-col sm:flex-row group">
        <div className="relative sm:w-56 md:w-64 shrink-0 bg-stone overflow-hidden">
          <Link to={`/product/${product.slug}`} className="block aspect-[4/3] sm:h-full">
            <div className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.03]">
              <ProductArtwork product={product} className="w-full h-full" />
            </div>
          </Link>
          {badge ? (
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-haldi text-white text-[11px] font-semibold shadow-xs">
              {badge}
            </span>
          ) : (
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-paper/95 border border-line text-[11px] font-semibold text-forest">
              {product.flavour}
            </span>
          )}
          <button
            type="button"
            onClick={handleToggleWishlist}
            aria-label={saved ? `Remove ${product.name} from saved` : `Save ${product.name}`}
            aria-pressed={saved}
            className={`absolute top-3 right-3 w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
              saved
                ? 'bg-surface border-terracotta/30 text-terracotta ug-badge-pop'
                : 'bg-paper/90 border-line text-ink hover:text-terracotta'
            }`}
          >
            <Heart className={`w-4 h-4 ${saved ? 'fill-terracotta' : ''}`} />
          </button>
        </div>

        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-semibold text-ink">
                    <Link
                      to={`/product/${product.slug}`}
                      className="hover:text-forest transition-colors"
                    >
                      {product.name}
                    </Link>
                  </h3>
                  {/* Live Verified Rating Pill (Only shown when real approved reviews exist) */}
                  {liveRating && (
                    <>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-forest text-white text-[11px] font-semibold tabular-nums">
                        <span>{liveRating.avg.toFixed(1)}</span>
                        <Star className="w-2.5 h-2.5 fill-white text-white" aria-hidden="true" />
                      </span>
                      <span className="text-xs text-muted tabular-nums">({liveRating.count})</span>
                    </>
                  )}
                </div>
                <p className="text-xs text-muted italic mt-0.5">
                  {product.botanicalName} · {product.flavour}
                </p>
              </div>

              <div className="flex items-center gap-3 text-xs text-muted">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                  <span>{product.harvestDays}</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <ThermometerSnowflake className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                  <span>{product.storageTemp}</span>
                </span>
              </div>
            </div>

            <p className="text-sm text-muted mt-2.5 leading-relaxed">
              {product.flavourNote}. {product.shelfLifeDays}.
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {product.keyNutrients.map((n) => (
                  <span
                    key={n}
                    className="text-[11px] font-medium px-2 py-0.5 rounded bg-paper border border-line text-muted"
                  >
                    {n}
                  </span>
                ))}
              </div>

              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest">
                <Truck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{etaLine}</span>
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-line flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5" role="group" aria-label="Pack size">
                {PACKS.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setPack(size)}
                    className={`min-h-[36px] px-3 py-1 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                      pack === size
                        ? 'bg-forest text-white border-forest'
                        : 'bg-paper text-ink border-line hover:border-forest'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>

              {onQuickView && (
                <button
                  type="button"
                  onClick={() => onQuickView(product)}
                  className="inline-flex items-center gap-1 min-h-[36px] px-2.5 text-xs font-semibold text-muted hover:text-forest rounded-md border border-line bg-paper transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Quick view</span>
                </button>
              )}

              {showCompare && (
                <button
                  type="button"
                  onClick={() => toggleCompare(product.id)}
                  aria-pressed={comparing}
                  className={`inline-flex items-center gap-1 min-h-[36px] px-2.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                    comparing
                      ? 'bg-forest-soft text-forest border-forest'
                      : 'bg-paper text-muted border-line hover:text-forest'
                  }`}
                >
                  <Scale className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{comparing ? 'Comparing' : 'Compare'}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-4">
              <div key={`${product.id}-list-${pack}`} className="text-right ug-price-tick">
                <div className="flex items-baseline justify-end gap-1.5">
                  <span className="text-lg font-semibold text-ink tabular-nums">
                    {formatINR(product.prices[pack])}
                  </span>
                  {savingsPct > 0 && (
                    <>
                      <span className="text-xs text-muted line-through tabular-nums">
                        {formatINR(equivalentMrp)}
                      </span>
                      <span className="text-[11px] font-semibold text-haldi tabular-nums">
                        {savingsPct}% off
                      </span>
                    </>
                  )}
                </div>
                <span className="text-[11px] text-muted tabular-nums">
                  {formatINR(per100g)} / 100 g
                </span>
              </div>

              {inCartQty > 0 ? (
                <div
                  className="inline-flex items-center bg-forest text-white rounded-lg overflow-hidden min-h-[42px]"
                  aria-label={`${product.name} (${pack}) quantity in cart`}
                >
                  <button
                    type="button"
                    onClick={() => updateQuantity(product.id, pack, inCartQty - 1)}
                    aria-label={`Decrease ${product.name} quantity`}
                    className="w-10 h-[42px] inline-flex items-center justify-center hover:bg-forest-dark transition-colors cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span
                    key={`lqty-${inCartQty}`}
                    className="w-7 text-center text-sm font-semibold tabular-nums ug-qty-tick"
                  >
                    {inCartQty}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(product.id, pack, inCartQty + 1)}
                    aria-label={`Increase ${product.name} quantity`}
                    className="w-10 h-[42px] inline-flex items-center justify-center hover:bg-forest-dark transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleAddToBag}
                  className="inline-flex items-center gap-1.5 px-4 min-h-[42px] rounded-lg text-sm font-semibold bg-terracotta hover:bg-terracotta-hover text-white transition-colors cursor-pointer active:scale-[0.98]"
                >
                  <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </WmCard>
    );
  }

  return (
    <WmCard className="overflow-hidden flex flex-col group">
      <div className="relative aspect-[4/3] overflow-hidden bg-stone">
        <Link to={`/product/${product.slug}`} className="block w-full h-full relative">
          <div className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.03]">
            <ProductArtwork product={product} className="w-full h-full" />
          </div>
          {hoverGalleryImage && (
            <img
              src={hoverGalleryImage}
              alt={`${product.name} alternate view`}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-out"
            />
          )}
        </Link>

        {/* Merchandising Badge (top-left) */}
        {badge ? (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-haldi text-white text-[11px] font-semibold shadow-xs pointer-events-none">
            {badge}
          </span>
        ) : (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-paper/95 border border-line text-[11px] font-semibold text-forest pointer-events-none">
            {product.flavour}
          </span>
        )}

        {/* Wishlist Heart (top-right) */}
        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={saved ? `Remove ${product.name} from saved` : `Save ${product.name}`}
          aria-pressed={saved}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
            saved
              ? 'bg-surface border-terracotta/30 text-terracotta ug-badge-pop'
              : 'bg-paper/90 border-line text-ink hover:text-terracotta'
          }`}
        >
          <Heart className={`w-4 h-4 ${saved ? 'fill-terracotta' : ''}`} />
        </button>

        {/* Quick View overlay button when provided */}
        {onQuickView && (
          <button
            type="button"
            onClick={() => onQuickView(product)}
            className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-paper/95 border border-line text-[11px] font-semibold text-ink hover:border-forest hover:text-forest transition-all cursor-pointer shadow-xs sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Quick View</span>
          </button>
        )}
      </div>

      <div className="p-4 sm:p-5 flex flex-col flex-1">
        {/* Title + Rating Pill Row */}
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base sm:text-lg font-semibold text-ink leading-snug">
            <Link
              to={`/product/${product.slug}`}
              className="hover:text-forest transition-colors"
            >
              {product.name}
            </Link>
          </h3>

          {liveRating && (
            <span
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-forest text-white text-[11px] font-semibold tabular-nums shrink-0 mt-0.5"
              aria-label={`Rated ${liveRating.avg.toFixed(1)} out of 5 from ${liveRating.count} reviews`}
            >
              <span>{liveRating.avg.toFixed(1)}</span>
              <Star className="w-2.5 h-2.5 fill-white text-white" aria-hidden="true" />
            </span>
          )}
        </div>

        <p className="text-xs text-muted mt-0.5">
          {product.flavour}
          {liveRating ? (
            <>
              {' '}· <span className="tabular-nums">{liveRating.count} {liveRating.count === 1 ? 'review' : 'reviews'}</span>
            </>
          ) : (
            <> · <span>{product.harvestDays}</span></>
          )}
        </p>

        <p className="text-xs sm:text-sm text-muted mt-2 leading-relaxed flex-1 line-clamp-2">
          {product.flavourNote}.
        </p>

        {/* Freshness & Delivery ETA Cue */}
        <p className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-forest">
          <Truck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{etaLine}</span>
        </p>

        {showCompare && (
          <div className="mt-2.5">
            <button
              type="button"
              onClick={() => toggleCompare(product.id)}
              aria-pressed={comparing}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md border transition-colors cursor-pointer ${
                comparing
                  ? 'bg-forest-soft text-forest border-forest'
                  : 'bg-paper text-muted border-line hover:text-forest'
              }`}
            >
              <Scale className="w-3 h-3" aria-hidden="true" />
              <span>{comparing ? 'Added to Compare' : 'Compare'}</span>
            </button>
          </div>
        )}

        <div className="mt-3.5 pt-3.5 border-t border-line">
          {/* Pack Size Selector */}
          <div className="flex items-center gap-1.5 mb-3" role="group" aria-label="Pack size">
            {PACKS.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setPack(size)}
                className={`flex-1 min-h-[34px] px-2 py-1 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                  pack === size
                    ? 'bg-forest text-white border-forest'
                    : 'bg-paper text-ink border-line hover:border-forest'
                }`}
              >
                {size}
              </button>
            ))}
          </div>

          {/* Price Anchor (MRP Strikethrough + % OFF) + Add/Stepper */}
          <div className="flex items-center justify-between gap-2">
            <div key={`${product.id}-grid-${pack}`} className="min-w-0 ug-price-tick">
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-lg font-semibold text-ink tabular-nums leading-tight">
                  {formatINR(product.prices[pack])}
                </span>
                {savingsPct > 0 && (
                  <>
                    <span className="text-xs text-muted line-through tabular-nums">
                      {formatINR(equivalentMrp)}
                    </span>
                    <span className="text-[11px] font-semibold text-haldi tabular-nums">
                      {savingsPct}% off
                    </span>
                  </>
                )}
              </div>
              <span className="text-[11px] text-muted tabular-nums block">
                {formatINR(per100g)} / 100 g
              </span>
            </div>

            {inCartQty > 0 ? (
              <div
                className="inline-flex items-center bg-forest text-white rounded-lg overflow-hidden min-h-[40px] shrink-0"
                aria-label={`${product.name} (${pack}) quantity in cart`}
              >
                <button
                  type="button"
                  onClick={() => updateQuantity(product.id, pack, inCartQty - 1)}
                  aria-label={`Decrease ${product.name} quantity`}
                  className="w-9 h-[40px] inline-flex items-center justify-center hover:bg-forest-dark transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span
                  key={`gqty-${inCartQty}`}
                  className="w-6 text-center text-sm font-semibold tabular-nums ug-qty-tick"
                >
                  {inCartQty}
                </span>
                <button
                  type="button"
                  onClick={() => updateQuantity(product.id, pack, inCartQty + 1)}
                  aria-label={`Increase ${product.name} quantity`}
                  className="w-9 h-[40px] inline-flex items-center justify-center hover:bg-forest-dark transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleAddToBag}
                className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-lg text-sm font-semibold bg-terracotta hover:bg-terracotta-hover text-white transition-colors cursor-pointer active:scale-[0.98] shrink-0"
              >
                <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </WmCard>
  );
}
