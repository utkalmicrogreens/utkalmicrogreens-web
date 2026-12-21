import { Link } from 'react-router-dom';
import { Lock, Minus, Plus, RefreshCw, Tag, Trash2 } from '../components/icons/FarmIcons';
import { formatINR, PACK_LABELS } from '../data/products';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { ProductArtwork } from '../components/ProductArtwork';
import { EmptyHarvestBagIllustration } from '../components/icons/UtkalIcons';
import { WmContainer, WmSurface } from '../components/ui/WatermelonContainer';

export function CartPage() {
  const { pricing, subtotalINR, updateQuantity, removeItem } = useCart();
  const { user } = useAuth();

  if (pricing.lines.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-5 sm:px-8 py-16 sm:py-20 text-center">
        <EmptyHarvestBagIllustration className="w-28 h-28 mx-auto mb-5" />
        <h1 className="text-3xl sm:text-4xl font-semibold text-ink">
          Your harvest bag is empty
        </h1>
        <p className="mt-3 text-muted">
          Add fresh 100 g trial punnets from the shop or build a weekly gym/kitchen
          supply plan.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3.5">
          <Link
            to="/shop"
            className="bg-terracotta hover:bg-terracotta-hover text-white font-semibold text-sm px-6 py-3.5 rounded-lg transition-colors"
          >
            Browse microgreens
          </Link>
          <Link
            to="/gyms-and-kitchens"
            className="border border-line bg-surface hover:border-forest text-ink font-semibold text-sm px-6 py-3.5 rounded-lg transition-colors"
          >
            View weekly supply plans
          </Link>
        </div>
      </div>
    );
  }

  return (
    <WmContainer className="py-14 sm:py-20">
      <h1 className="text-3xl sm:text-4xl font-semibold text-ink">Your harvest bag</h1>
      <p className="mt-2 text-muted text-sm">
        Chilled 2°C–4°C dispatch from Bhubaneswar, Odisha. 0% GST on fresh produce.
      </p>

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-8 divide-y divide-line border-t border-b border-line">
          {pricing.lines.map((line) => {
            const { item, product, cadence, offerTag } = line;
            const opts = { cadence, offerTag };

            return (
              <div
                key={line.key}
                className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <Link
                    to={`/product/${product.slug}`}
                    className="w-20 h-16 rounded border border-line overflow-hidden shrink-0"
                  >
                    <ProductArtwork product={product} className="w-full h-full" />
                  </Link>
                  <div>
                    <Link
                      to={`/product/${product.slug}`}
                      className="font-semibold text-ink hover:text-forest transition-colors"
                    >
                      {product.name}
                    </Link>
                    <p className="text-xs text-muted mt-0.5 tabular-nums">
                      {PACK_LABELS[item.packSize]} ·{' '}
                      {line.discountPct > 0 ? (
                        <>
                          <span className="font-semibold text-forest">
                            {formatINR(line.effectiveUnitPriceINR)} each
                          </span>{' '}
                          <span className="line-through text-muted/75">
                            {formatINR(line.listUnitPriceINR)}
                          </span>
                        </>
                      ) : (
                        `${formatINR(line.listUnitPriceINR)} each`
                      )}
                    </p>
                    {line.offerBadge && (
                      <span className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-forest-soft text-forest text-[11px] font-semibold">
                        <RefreshCw className="w-3 h-3" aria-hidden="true" />
                        <span>{line.offerBadge}</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-5">
                  <div className="inline-flex items-center border border-line rounded-md bg-surface">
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
                      className="size-10 shrink-0 grid place-items-center text-ink hover:bg-stone transition-colors cursor-pointer"
                      aria-label={`Decrease ${product.name} quantity`}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3.5 text-sm font-semibold tabular-nums">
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
                      className="size-10 shrink-0 grid place-items-center text-ink hover:bg-stone transition-colors cursor-pointer"
                      aria-label={`Increase ${product.name} quantity`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="text-right tabular-nums w-24">
                    <p className="font-semibold text-ink">
                      {formatINR(line.lineFinalTotalINR)}
                    </p>
                    {line.lineFinalTotalINR < line.lineListTotalINR && (
                      <p className="text-xs text-muted line-through">
                        {formatINR(line.lineListTotalINR)}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(item.productId, item.packSize, opts)}
                    className="size-10 shrink-0 grid place-items-center text-muted hover:text-terracotta transition-colors cursor-pointer"
                    aria-label={`Remove ${product.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <WmSurface className="lg:col-span-4 p-6">
          <h2 className="text-xl font-semibold text-ink">Order summary</h2>

          <dl className="mt-5 space-y-3 text-sm border-b border-line pb-5">
            {pricing.offerSavingsINR > 0 && (
              <>
                <div className="flex justify-between">
                  <dt className="text-muted">List subtotal</dt>
                  <dd className="text-muted line-through tabular-nums">
                    {formatINR(pricing.listSubtotalINR)}
                  </dd>
                </div>
                <div className="flex justify-between text-forest font-semibold">
                  <dt className="inline-flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {pricing.sampleKitDiscountINR > 0
                        ? 'Tasting Kit savings'
                        : pricing.volumeTier.discountPct > 0
                        ? `${pricing.volumeTier.name} bulk (-${pricing.volumeTier.discountPct}%)`
                        : 'Weekly auto-harvest (-10%)'}
                    </span>
                  </dt>
                  <dd className="tabular-nums">
                    −{formatINR(pricing.offerSavingsINR)}
                  </dd>
                </div>
              </>
            )}

            <div className="flex justify-between">
              <dt className="text-muted">Items subtotal</dt>
              <dd className="font-semibold text-ink tabular-nums">
                {formatINR(subtotalINR)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Chilled delivery (est.)</dt>
              <dd className="text-ink font-medium tabular-nums">
                {pricing.deliveryFeeEstimateINR === 0
                  ? 'Free'
                  : formatINR(pricing.deliveryFeeEstimateINR)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">GST (Fresh produce)</dt>
              <dd className="text-muted">0% (Exempt)</dd>
            </div>
          </dl>

          <div className="mt-5 flex justify-between items-baseline">
            <span className="text-sm font-semibold text-ink">Bag subtotal</span>
            <span className="text-2xl font-semibold text-ink tabular-nums">
              {formatINR(subtotalINR)}
            </span>
          </div>

          {!user && (
            <p className="mt-4 text-xs text-muted flex items-start gap-2 bg-paper border border-line rounded-lg p-3">
              <Lock className="w-3.5 h-3.5 text-forest shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                An account is required to confirm your delivery address and track
                your harvest order.
              </span>
            </p>
          )}

          {user ? (
            <Link
              to="/checkout"
              className="mt-6 block w-full text-center bg-terracotta hover:bg-terracotta-hover text-white font-semibold text-sm px-6 py-3.5 rounded-lg transition-colors"
            >
              Proceed to checkout · {formatINR(subtotalINR)}
            </Link>
          ) : (
            <Link
              to="/login"
              state={{
                from: { pathname: '/checkout' },
                reason:
                  'Sign in or create an account to confirm your delivery address and place your order.',
              }}
              className="mt-6 block w-full text-center bg-terracotta hover:bg-terracotta-hover text-white font-semibold text-sm px-6 py-3.5 rounded-lg transition-colors"
            >
              Sign in to checkout · {formatINR(subtotalINR)}
            </Link>
          )}

          <p className="mt-3 text-center text-xs text-muted">
            Covered by our{' '}
            <Link
              to="/policies#replacement"
              className="text-forest font-semibold hover:underline"
            >
              6-hour freshness replacement policy
            </Link>
            .
          </p>
        </WmSurface>
      </div>
    </WmContainer>
  );
}
