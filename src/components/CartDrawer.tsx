import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Lock,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  X,
} from './icons/FarmIcons';
import {
  FREE_DELIVERY_THRESHOLD_INR,
  useCart,
} from '../context/CartContext';
import { useCatalog } from '../context/CatalogContext';
import { useAuth } from '../context/AuthContext';
import { formatINR, PACK_LABELS } from '../data/products';
import { EmptyHarvestBagIllustration } from './icons/UtkalIcons';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function CartDrawer() {
  const {
    items,
    pricing,
    totalCount,
    subtotalINR,
    drawerOpen,
    closeDrawer,
    addItem,
    updateQuantity,
    removeItem,
  } = useCart();
  const { products } = useCatalog();
  const { user } = useAuth();
  const navigate = useNavigate();

  const dialogRef = useRef<HTMLElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // Full WCAG Modal Dialog Focus Management:
  // 1. Capture trigger focus before open
  // 2. Move focus inside dialog on open
  // 3. Trap Tab / Shift+Tab inside dialog
  // 4. Close on Escape & restore focus to trigger on close
  useEffect(() => {
    if (!drawerOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeDrawer();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey) {
          if (
            document.activeElement === first ||
            !dialogRef.current.contains(document.activeElement)
          ) {
            e.preventDefault();
            last.focus();
          }
        } else if (
          document.activeElement === last ||
          !dialogRef.current.contains(document.activeElement)
        ) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [drawerOpen, closeDrawer]);

  // Do NOT render focusable controls when closed (fixes axe-core hidden-panel violation)
  if (!drawerOpen) return null;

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
          reason:
            'Sign in or create an account to confirm your delivery address and place your order.',
        },
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50">
      {/* Backdrop */}
      <div
        onClick={closeDrawer}
        aria-hidden="true"
        className="absolute inset-0 bg-ink/40 backdrop-blur-[1px]"
      />

      {/* Slide-over Dialog */}
      <aside
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
        className="absolute top-0 right-0 h-full w-full max-w-md bg-paper border-l border-line shadow-2xl flex flex-col"
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 bg-surface border-b border-line flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShoppingBag active={totalCount > 0} className="w-5 h-5 text-forest" aria-hidden="true" />
            <h2
              id="cart-drawer-title"
              className="text-lg font-semibold text-ink"
            >
              Your Harvest Bag
              <span className="ml-2 text-xs font-sans font-semibold text-muted tabular-nums">
                ({totalCount} {totalCount === 1 ? 'pack' : 'packs'})
              </span>
            </h2>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={closeDrawer}
            aria-label="Close harvest bag"
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-line bg-paper text-ink hover:border-forest transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Free Chilled Delivery Progress Bar */}
        <div
          key={
            remainingForFreeDelivery === 0 && subtotalINR > 0
              ? 'unlocked'
              : 'progress'
          }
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
          {pricing.lines.length === 0 ? (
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
                <span>Browse Microgreens</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {pricing.lines.map((line) => {
                const { item, product, cadence, offerTag } = line;
                const opts = { cadence, offerTag };

                return (
                  <div
                    key={line.key}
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
                          <p className="text-xs text-muted mt-0.5 tabular-nums">
                            {PACK_LABELS[item.packSize]} ·{' '}
                            {line.discountPct > 0 ? (
                              <>
                                <span className="font-semibold text-forest">
                                  {formatINR(line.effectiveUnitPriceINR)}
                                </span>{' '}
                                <span className="line-through text-muted/75">
                                  {formatINR(line.listUnitPriceINR)}
                                </span>
                              </>
                            ) : (
                              formatINR(line.listUnitPriceINR)
                            )}
                          </p>
                          {line.offerBadge && (
                            <span className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-forest-soft text-forest text-[11px] font-semibold">
                              <RefreshCw
                                className="w-3 h-3 shrink-0"
                                aria-hidden="true"
                              />
                              <span>{line.offerBadge}</span>
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            removeItem(item.productId, item.packSize, opts)
                          }
                          aria-label={`Remove ${product.name}`}
                          className="size-10 shrink-0 grid place-items-center text-muted hover:text-terracotta transition-colors cursor-pointer"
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
                                item.quantity - 1,
                                opts
                              )
                            }
                            aria-label={`Decrease ${product.name} quantity`}
                            className="size-10 shrink-0 grid place-items-center text-ink hover:bg-stone transition-colors cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-3 text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(
                                item.productId,
                                item.packSize,
                                item.quantity + 1,
                                opts
                              )
                            }
                            aria-label={`Increase ${product.name} quantity`}
                            className="size-10 shrink-0 grid place-items-center text-ink hover:bg-stone transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="text-right tabular-nums">
                          <p className="text-sm font-semibold text-ink">
                            {formatINR(line.lineFinalTotalINR)}
                          </p>
                          {line.lineFinalTotalINR < line.lineListTotalINR && (
                            <p className="text-[11px] text-muted line-through">
                              {formatINR(line.lineListTotalINR)}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Quick 100g Trial Add-on Upsell */}
              {upsellProduct && (
                <div className="mt-4 p-3.5 rounded-xl border border-dashed border-forest/35 bg-forest-soft/40">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-forest mb-2">
                    Add a fresh 100 g trial punnet
                  </p>
                  <div className="flex items-center gap-3">
                    <img
                      src={upsellProduct.image}
                      alt={upsellProduct.name}
                      className="w-11 h-11 rounded-md object-cover border border-line shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-ink truncate">
                        {upsellProduct.name}
                      </p>
                      <p className="text-[11px] text-muted tabular-nums">
                        100 g punnet · {formatINR(upsellProduct.prices['100g'])}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => addItem(upsellProduct.id, '100g', 1)}
                      className="px-3 py-1.5 rounded-md bg-forest hover:bg-forest-dark text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
                    >
                      + Add
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        {pricing.lines.length > 0 && (
          <div className="px-5 py-4 bg-surface border-t border-line space-y-2.5">
            {pricing.sampleKitDiscountINR > 0 && (
              <div className="flex items-center justify-between text-xs font-semibold text-forest bg-forest-soft/70 px-3 py-2 rounded-lg">
                <span className="inline-flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Commercial Tasting Kit ({pricing.sampleKitSets} × ₹499)
                  </span>
                </span>
                <span className="tabular-nums">
                  −{formatINR(pricing.sampleKitDiscountINR)}
                </span>
              </div>
            )}

            {pricing.offerSavingsINR > 0 &&
              pricing.sampleKitDiscountINR === 0 && (
                <div className="flex items-center justify-between text-xs font-semibold text-forest bg-forest-soft/70 px-3 py-2 rounded-lg">
                  <span className="inline-flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {pricing.volumeTier.discountPct > 0
                        ? `${pricing.volumeTier.name} Bulk Discount (-${pricing.volumeTier.discountPct}%)`
                        : 'Weekly Auto-Harvest Savings (-10%)'}
                    </span>
                  </span>
                  <span className="tabular-nums">
                    −{formatINR(pricing.offerSavingsINR)}
                  </span>
                </div>
              )}

            <div className="space-y-1">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium text-muted">Subtotal</span>
                <div className="text-right tabular-nums">
                  {pricing.offerSavingsINR > 0 && (
                    <span className="text-xs text-muted line-through mr-2">
                      {formatINR(pricing.listSubtotalINR)}
                    </span>
                  )}
                  <span className="text-xl font-semibold text-ink">
                    {formatINR(subtotalINR)}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs text-muted">
                <span>Chilled delivery (est.)</span>
                <span className="font-semibold text-ink tabular-nums">
                  {pricing.deliveryFeeEstimateINR === 0
                    ? 'Free'
                    : formatINR(pricing.deliveryFeeEstimateINR)}
                </span>
              </div>
              <p className="text-[11px] text-muted">
                0% GST (fresh produce) · 6-hour freshness replacement policy
              </p>
            </div>

            {!user && (
              <p className="text-[11px] font-medium text-muted flex items-center gap-1.5 bg-paper border border-line rounded-lg px-2.5 py-1.5">
                <Lock className="w-3 h-3 text-forest shrink-0" aria-hidden="true" />
                <span>Sign in or create an account on the next step to place your order.</span>
              </p>
            )}

            <button
              type="button"
              onClick={handleCheckout}
              className="w-full inline-flex items-center justify-center gap-2 bg-terracotta hover:bg-terracotta-hover text-white font-semibold text-sm py-3.5 px-5 rounded-lg transition-colors cursor-pointer"
            >
              <span>
                {user
                  ? `Proceed to Checkout · ${formatINR(subtotalINR)}`
                  : `Sign in to Checkout · ${formatINR(subtotalINR)}`}
              </span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <div className="flex items-center justify-between text-xs text-muted pt-0.5">
              <Link
                to="/cart"
                onClick={closeDrawer}
                className="font-semibold hover:text-forest transition-colors"
              >
                View full bag
              </Link>
              <Link
                to="/policies#replacement"
                onClick={closeDrawer}
                className="hover:text-forest transition-colors"
              >
                Shipping &amp; replacement terms
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
