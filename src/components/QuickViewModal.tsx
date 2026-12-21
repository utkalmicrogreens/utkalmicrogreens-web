import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  ThermometerSnowflake,
  X,
} from './icons/FarmIcons';
import {
  formatINR,
  MicrogreenProduct,
  PACK_LABELS,
  PackSize,
} from '../data/products';
import { useCart } from '../context/CartContext';
import { useShopPreferences } from '../context/ShopPreferencesContext';

interface QuickViewModalProps {
  product: MicrogreenProduct | null;
  initialPack?: PackSize;
  onClose: () => void;
}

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

export function QuickViewModal({
  product,
  initialPack = '500g',
  onClose,
}: QuickViewModalProps) {
  const { addItem, updateQuantity, getItemQuantity, openDrawer } = useCart();
  const { isWishlisted, toggleWishlist, recordRecentlyViewed } = useShopPreferences();
  const [pack, setPack] = useState<PackSize>(initialPack);

  useEffect(() => {
    setPack(initialPack);
  }, [initialPack, product?.id]);

  useEffect(() => {
    if (product?.slug) {
      recordRecentlyViewed(product.slug);
    }
  }, [product?.slug, recordRecentlyViewed]);

  useEffect(() => {
    if (!product) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [product?.id, onClose]);

  if (!product) return null;

  const inCartQty = getItemQuantity(product.id, pack);
  const saved = isWishlisted(product.id);
  const savingsPct = getSavingsPercent(product, pack);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view: ${product.name}`}
    >
      <div
        onClick={onClose}
        className="absolute inset-0 bg-ink/45 backdrop-blur-[1px]"
      />

      <div className="relative z-10 w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-paper border border-line rounded-2xl shadow-2xl ug-fade-up">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quick view"
          className="absolute top-3.5 right-3.5 z-20 w-10 h-10 rounded-full bg-surface border border-line text-ink hover:border-forest inline-flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Left Photo */}
          <div className="md:col-span-5 bg-stone relative">
            <img
              src={product.image}
              alt={product.name}
              className="w-full h-60 md:h-full object-cover block"
            />
            <span className="absolute top-3.5 left-3.5 px-2.5 py-1 rounded-md bg-paper/95 border border-line text-[11px] font-semibold text-forest">
              {product.flavour}
            </span>
          </div>

          {/* Right Details */}
          <div className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-start justify-between gap-3 pr-8">
                <div>
                  <h2 className="text-2xl font-semibold text-ink">{product.name}</h2>
                  <p className="text-xs text-muted italic mt-0.5">
                    {product.botanicalName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  aria-label={saved ? 'Remove from saved' : 'Save variety'}
                  aria-pressed={saved}
                  className={`w-10 h-10 rounded-full border inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    saved
                      ? 'bg-surface border-terracotta/30 text-terracotta'
                      : 'bg-surface border-line text-ink hover:text-terracotta'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${saved ? 'fill-terracotta' : ''}`} />
                </button>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                  <span>Harvest: {product.harvestDays}</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <ThermometerSnowflake className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                  <span>{product.shelfLifeDays} ({product.storageTemp})</span>
                </span>
              </div>

              <p className="mt-3.5 text-sm text-muted leading-relaxed">
                {product.description}
              </p>

              <div className="mt-3.5 flex flex-wrap gap-1.5">
                {product.keyNutrients.map((n) => (
                  <span
                    key={n}
                    className="text-[11px] font-semibold px-2 py-0.5 rounded bg-forest-soft text-forest"
                  >
                    {n}
                  </span>
                ))}
              </div>
            </div>

            {/* Pack Selector & CTA */}
            <div className="pt-4 border-t border-line">
              <div className="grid grid-cols-3 gap-2 mb-4" role="group" aria-label="Pack size">
                {PACKS.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setPack(size)}
                    className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      pack === size
                        ? 'bg-forest text-white border-forest'
                        : 'bg-surface text-ink border-line hover:border-forest'
                    }`}
                  >
                    <span className="block text-xs font-semibold">{size}</span>
                    <span
                      className={`block text-xs mt-0.5 tabular-nums ${
                        pack === size ? 'text-forest-soft' : 'text-muted'
                      }`}
                    >
                      {formatINR(product.prices[size])}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xl font-semibold text-ink tabular-nums">
                      {formatINR(product.prices[pack])}
                    </span>
                    {savingsPct > 0 && (
                      <span className="text-[11px] font-semibold text-haldi bg-haldi-soft px-2 py-0.5 rounded tabular-nums">
                        Save {savingsPct}%
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted tabular-nums">
                    {PACK_LABELS[pack]} · {formatINR(getPer100g(product, pack))}/100 g
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {inCartQty > 0 ? (
                    <div className="inline-flex items-center bg-forest text-white rounded-lg overflow-hidden min-h-[42px]">
                      <button
                        type="button"
                        onClick={() => updateQuantity(product.id, pack, inCartQty - 1)}
                        aria-label="Decrease quantity"
                        className="w-10 h-[42px] inline-flex items-center justify-center hover:bg-forest-dark cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm font-semibold tabular-nums">
                        {inCartQty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(product.id, pack, inCartQty + 1)}
                        aria-label="Increase quantity"
                        className="w-10 h-[42px] inline-flex items-center justify-center hover:bg-forest-dark cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        addItem(product.id, pack, 1);
                        onClose();
                        openDrawer();
                      }}
                      className="inline-flex items-center gap-2 px-5 min-h-[42px] rounded-lg bg-terracotta hover:bg-terracotta-hover text-white text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                      <span>Add to Bag</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-line flex justify-end">
                <Link
                  to={`/product/${product.slug}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:underline underline-offset-4"
                >
                  <span>View full product details &amp; reviews</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
