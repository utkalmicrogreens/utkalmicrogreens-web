import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { formatINR, PACK_LABELS } from '../data/products';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { ProductArtwork } from '../components/ProductArtwork';
import { EmptyHarvestBagIllustration } from '../components/icons/UtkalIcons';
import { WmContainer, WmSurface } from '../components/ui/WatermelonContainer';

export function CartPage() {
  const { items, subtotalINR, updateQuantity, removeItem, getProduct } =
    useCart();
  const { user } = useAuth();

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-5 sm:px-8 py-16 sm:py-20 text-center">
        <EmptyHarvestBagIllustration className="w-28 h-28 mx-auto mb-5" />
        <h1 className="text-3xl sm:text-4xl font-semibold text-ink">
          Your cart is empty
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
            Browse micro-greens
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
      <h1 className="text-3xl sm:text-4xl font-semibold text-ink">Your cart</h1>
      <p className="mt-2 text-muted text-sm">
        Pan-India chilled delivery for homes, gyms, cafés, and kitchens. 0% GST
        on fresh produce.
      </p>

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-8 divide-y divide-line border-t border-b border-line">
          {items.map((item) => {
            const product = getProduct(item.productId);
            if (!product) return null;
            const unitPrice = product.prices[item.packSize];

            return (
              <div
                key={`${item.productId}-${item.packSize}`}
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
                    <p className="text-xs text-muted mt-0.5">
                      {PACK_LABELS[item.packSize]} · {formatINR(unitPrice)} each
                    </p>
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
                          item.quantity - 1
                        )
                      }
                      className="p-2 text-ink hover:bg-stone transition-colors cursor-pointer"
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
                          item.quantity + 1
                        )
                      }
                      className="p-2 text-ink hover:bg-stone transition-colors cursor-pointer"
                      aria-label={`Increase ${product.name} quantity`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="font-semibold text-ink tabular-nums w-20 text-right">
                    {formatINR(unitPrice * item.quantity)}
                  </p>

                  <button
                    type="button"
                    onClick={() => removeItem(item.productId, item.packSize)}
                    className="p-2 text-muted hover:text-terracotta transition-colors cursor-pointer"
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
            <div className="flex justify-between">
              <dt className="text-muted">Items subtotal</dt>
              <dd className="font-semibold text-ink tabular-nums">
                {formatINR(subtotalINR)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Delivery region</dt>
              <dd className="text-ink font-medium">India only</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">GST (Fresh produce)</dt>
              <dd className="text-muted">0% (Exempt)</dd>
            </div>
          </dl>

          <div className="mt-5 flex justify-between items-baseline">
            <span className="text-sm font-semibold text-ink">Total</span>
            <span className="text-2xl font-semibold text-ink tabular-nums">
              {formatINR(subtotalINR)}
            </span>
          </div>

          {user ? (
            <Link
              to="/checkout"
              className="mt-6 block w-full text-center bg-terracotta hover:bg-terracotta-hover text-white font-semibold text-sm px-6 py-3.5 rounded-md transition-colors"
            >
              Proceed to checkout
            </Link>
          ) : (
            <Link
              to="/login"
              state={{
                from: { pathname: '/checkout' },
                reason: 'Sign in or create an account to confirm your delivery address and place your order.',
              }}
              className="mt-6 block w-full text-center bg-terracotta hover:bg-terracotta-hover text-white font-semibold text-sm px-6 py-3.5 rounded-lg transition-colors"
            >
              Sign in to checkout
            </Link>
          )}
        </WmSurface>
      </div>
    </WmContainer>
  );
}
