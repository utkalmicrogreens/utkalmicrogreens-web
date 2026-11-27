import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  FREE_DELIVERY_THRESHOLD_INR,
  useCart,
} from '../context/CartContext';
import { useCatalog } from '../context/CatalogContext';
import { useAuth } from '../context/AuthContext';
import { formatINR, PACK_LABELS } from '../data/products';
import { EmptyHarvestBagIllustration } from './icons/UtkalIcons';

export function CartDrawer() {
  const {
    items,
    totalCount,
    subtotalINR,
    drawerOpen,
    closeDrawer,
    addItem,
    updateQuantity,
    removeItem,
    getProduct,
  } = useCart();
  const { products } = useCatalog();
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!drawerOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKey);
    };
  }, [drawerOpen, closeDrawer]);

  const remainingForFreeDelivery = Math.max(
    0,
    FREE_DELIVERY_THRESHOLD_INR - subtotalINR
  );
  const progressPct = Math.min(
    100,
    Math.round((subtotalINR / FREE_DELIVERY_THRESHOLD_INR) * 100)
  );

  // Suggest one in-stock product not yet in the cart as a quick 100g add-on
  const inCartProductIds = new Set(items.map((i) => i.productId));
  const upsellProduct = products.find(
    (p) => p.inStock !== false && !inCartProductIds.has(p.id)
  );

  const handleCheckout = () => {
    closeDrawer();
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

  return (
    <div
      className={`fixed inset-0 z-50 transition-opacity duration-200 ${
        drawerOpen
          ? 'opacity-100 pointer-events-auto'
          : 'opacity-0 pointer-events-none'
      }`}
      aria-hidden={!drawerOpen}
    >
      {/* Backdrop */}
      <div
        onClick={closeDrawer}
        className="absolute inset-0 bg-ink/40 backdrop-blur-[1px]"
      />

      {/* Slide-over Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className={`absolute top-0 right-0 h-full w-full max-w-md bg-paper border-l border-line shadow-2xl flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          drawerOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 bg-surface border-b border-line flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-forest" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-ink">
              Your Harvest Bag
              <span className="ml-2 text-xs font-sans font-semibold text-muted tabular-nums">
                ({totalCount} {totalCount === 1 ? 'pack' : 'packs'})
              </span>
            </h2>
          </div>

          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close cart"
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-line bg-paper text-ink hover:border-forest transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Free Chilled Delivery Progress Bar */}
        <div
          key={remainingForFreeDelivery === 0 && subtotalINR > 0 ? 'unlocked' : 'progress'}
          className={`px-5 py-3 border-b border-line transition-colors ${
            remainingForFreeDelivery === 0 && subtotalINR > 0
              ? 'bg-forest-soft ug-unlock-pulse'
              : 'bg-forest-soft/70'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-forest">
            {remainingForFreeDelivery === 0 && subtotalINR > 0 ? (
              <>
                <span className="w-5 h-5 rounded-full bg-forest text-white inline-flex items-center justify-center shrink-0 ug-badge-pop">
                  <Check className="w-3 h-3" aria-hidden="true" />
                </span>
                <span>Free chilled delivery unlocked!</span>
              </>
            ) : (
              <>
                <Truck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {subtotalINR === 0
                    ? `Free chilled delivery on orders over ${formatINR(
                        FREE_DELIVERY_THRESHOLD_INR
                      )}`
                    : `Add ${formatINR(
                        remainingForFreeDelivery
                      )} more for free chilled delivery`}
                </span>
              </>
            )}
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-line overflow-hidden">
            <div
              className="h-full rounded-full bg-forest transition-[width] duration-300 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <EmptyHarvestBagIllustration className="w-24 h-24 mb-4" />
              <p className="text-base font-semibold text-ink">
                Your harvest bag is empty
              </p>
              <p className="mt-1.5 text-sm text-muted max-w-xs">
                Add fresh 100 g trial punnets, 500 g kitchen packs, or 1 kg bulk
                trays—no login required.
              </p>
              <Link
                to="/shop"
                onClick={closeDrawer}
                className="mt-6 inline-flex items-center gap-2 bg-terracotta hover:bg-terracotta-hover text-white text-sm font-semibold px-5 py-3 rounded-lg transition-colors"
              >
                <span>Browse Micro-Greens</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => {
                const product = getProduct(item.productId);
                if (!product) return null;
                const unitPrice = product.prices[item.packSize];

                return (
                  <div
                    key={`${item.productId}-${item.packSize}`}
                    className="p-3.5 bg-surface border border-line rounded-xl flex gap-3.5"
                  >
                    <Link
                      to={`/product/${product.slug}`}
                      onClick={closeDrawer}
                      className="w-16 h-16 rounded-lg overflow-hidden border border-line shrink-0 bg-stone"
                    >
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </Link>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            to={`/product/${product.slug}`}
                            onClick={closeDrawer}
                            className="text-sm font-semibold text-ink hover:text-forest truncate block"
                          >
                            {product.name}
                          </Link>
                          <p className="text-xs text-muted mt-0.5">
                            {PACK_LABELS[item.packSize]} · {formatINR(unitPrice)}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            removeItem(item.productId, item.packSize)
                          }
                          aria-label={`Remove ${product.name}`}
                          className="p-1.5 text-muted hover:text-terracotta transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-3">
                        <div className="inline-flex items-center border border-line rounded-lg bg-paper">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(
                                item.productId,
                                item.packSize,
                                item.quantity - 1
                              )
                            }
                            aria-label={`Decrease ${product.name} quantity`}
                            className="w-8 h-8 inline-flex items-center justify-center text-ink hover:bg-stone transition-colors cursor-pointer rounded-l-lg"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span
                            key={`dqty-${item.quantity}`}
                            className="w-8 text-center text-xs font-semibold text-ink tabular-nums ug-qty-tick"
                          >
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(
                                item.productId,
                                item.packSize,
                                item.quantity + 1
                              )
                            }
                            aria-label={`Increase ${product.name} quantity`}
                            className="w-8 h-8 inline-flex items-center justify-center text-ink hover:bg-stone transition-colors cursor-pointer rounded-r-lg"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="text-sm font-semibold text-ink tabular-nums">
                          {formatINR(unitPrice * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Quick Add-On Upsell when below free delivery threshold */}
              {upsellProduct && remainingForFreeDelivery > 0 && (
                <div className="mt-4 p-3.5 rounded-xl bg-stone/70 border border-line">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-2.5">
                    Add a fresh 100 g trial punnet
                  </p>
                  <div className="flex items-center gap-3">
                    <img
                      src={upsellProduct.image}
                      alt={upsellProduct.name}
                      className="w-11 h-11 rounded-lg object-cover border border-line shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-ink truncate">
                        {upsellProduct.name} (100 g)
                      </p>
                      <p className="text-xs text-muted tabular-nums">
                        {formatINR(upsellProduct.prices['100g'])}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => addItem(upsellProduct.id, '100g', 1)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-surface border border-forest text-forest hover:bg-forest hover:text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        {items.length > 0 && (
          <div className="px-5 py-4 bg-surface border-t border-line space-y-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-muted text-xs">
                <span>GST (Fresh produce)</span>
                <span>0% (Exempt)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-ink">Subtotal</span>
                <span className="text-xl font-semibold text-ink tabular-nums">
                  {formatINR(subtotalINR)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              className="w-full min-h-[54px] inline-flex items-center justify-center gap-2 bg-terracotta hover:bg-terracotta-hover text-white font-bold text-sm sm:text-base px-5 rounded-xl shadow-[0_8px_20px_rgba(184,59,26,0.24)] transition-all cursor-pointer active:scale-[0.98] tabular-nums"
            >
              <span>Proceed to Checkout · {formatINR(subtotalINR)}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <Link
              to="/cart"
              onClick={closeDrawer}
              className="block w-full text-center text-xs font-semibold text-muted hover:text-forest py-1 transition-colors"
            >
              View full cart page
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
