import { useLocation } from 'react-router-dom';
import { ArrowRight } from './icons/FarmIcons';
import {
  FREE_DELIVERY_THRESHOLD_INR,
  useCart,
} from '../context/CartContext';

/**
 * Blinkit / Amazon-inspired Floating Mobile Cart Bar.
 * Shows pack count + overlapping variety thumbnails + View Bag CTA
 * WITHOUT flashing a running ₹ total while browsing (avoids "Pain of Paying").
 */
export function FloatingCartBar() {
  const { items, totalCount, subtotalINR, drawerOpen, openDrawer, getProduct } =
    useCart();
  const { pathname } = useLocation();

  const hiddenRoute =
    pathname.startsWith('/cart') ||
    pathname.startsWith('/checkout') ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/product/');

  if (totalCount === 0 || drawerOpen || hiddenRoute) {
    return null;
  }

  const freeDeliveryUnlocked = subtotalINR >= FREE_DELIVERY_THRESHOLD_INR;

  // Deduplicate up to 3 distinct product thumbnails for the overlapping stack
  const uniqueThumbs: Array<{ id: string; name: string; image: string }> = [];
  const seen = new Set<string>();
  for (const item of items) {
    if (seen.has(item.productId)) continue;
    const product = getProduct(item.productId);
    if (product) {
      seen.add(item.productId);
      uniqueThumbs.push({
        id: product.id,
        name: product.name,
        image: product.image,
      });
    }
    if (uniqueThumbs.length >= 3) break;
  }

  return (
    <div className="md:hidden fixed bottom-[72px] left-3 right-3 z-30 pointer-events-none ug-fade-up">
      <button
        type="button"
        onClick={openDrawer}
        aria-label={`View harvest bag with ${totalCount} ${totalCount === 1 ? 'pack' : 'packs'}`}
        className="pointer-events-auto w-full min-h-[56px] rounded-2xl bg-forest hover:bg-forest-dark text-white px-3.5 py-2.5 flex items-center justify-between gap-3 shadow-[0_12px_30px_rgba(27,67,50,0.34)] border border-white/10 active:scale-[0.985] transition-all cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {uniqueThumbs.length > 0 && (
            <div className="flex items-center -space-x-2 shrink-0">
              {uniqueThumbs.map((thumb) => (
                <img
                  key={thumb.id}
                  src={thumb.image}
                  alt={thumb.name}
                  className="w-8 h-8 rounded-full object-cover border-2 border-forest bg-stone"
                />
              ))}
            </div>
          )}

          <div className="text-left min-w-0">
            <p className="text-xs font-bold leading-tight tabular-nums">
              {totalCount} {totalCount === 1 ? 'pack' : 'packs'} in bag
            </p>
            <p className="text-[11px] text-forest-soft/90 leading-tight mt-0.5 truncate">
              {freeDeliveryUnlocked
                ? 'Free chilled delivery unlocked!'
                : 'Tap View Bag for pricing & checkout'}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-terracotta text-white text-xs font-bold shrink-0">
          <span>View Bag</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </span>
      </button>
    </div>
  );
}
