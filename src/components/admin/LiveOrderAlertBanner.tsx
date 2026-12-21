import { Link } from 'react-router-dom';
import { ArrowRight, BellRing, X } from '../icons/FarmIcons';
import { isStaffRole, useAuth } from '../../context/AuthContext';
import { useOrders } from '../../context/OrdersContext';
import { formatINR } from '../../data/products';

/**
 * Floating real-time new-order notification banner visible strictly to
 * signed-in Owner, Manager, and Fulfillment staff whenever any customer
 * confirms a new order at Checkout (powered by Supabase Realtime).
 */
export function LiveOrderAlertBanner() {
  const { user } = useAuth();
  const { latestLiveOrder, dismissLiveOrderAlert } = useOrders();

  if (!user || !isStaffRole(user.role) || !latestLiveOrder) {
    return null;
  }

  const isBulk = latestLiveOrder.orderType === 'bulk';

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed top-4 right-4 left-4 sm:left-auto sm:w-[400px] z-50 ug-fade-up"
    >
      <div className="rounded-2xl bg-forest text-white border border-white/15 shadow-[0_18px_45px_rgba(18,46,34,0.38)] p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-terracotta text-white inline-flex items-center justify-center shrink-0">
              <BellRing className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-haldi-soft">
                New {isBulk ? 'B2B Bulk' : 'Home'} Order Received
              </p>
              <p className="text-sm font-bold text-white tabular-nums">
                {latestLiveOrder.orderId} · {formatINR(latestLiveOrder.totalINR)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={dismissLiveOrderAlert}
            aria-label="Dismiss order notification"
            className="p-1 text-forest-soft/80 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-2.5 text-xs text-forest-soft/95 leading-relaxed">
          <strong className="text-white">{latestLiveOrder.businessName}</strong>{' '}
          ({latestLiveOrder.city}, {latestLiveOrder.pinCode}) ·{' '}
          {latestLiveOrder.items.length}{' '}
          {latestLiveOrder.items.length === 1 ? 'variety' : 'varieties'}
        </p>

        <div className="mt-3.5 flex items-center gap-2">
          <Link
            to="/admin"
            onClick={dismissLiveOrderAlert}
            className="flex-1 min-h-[38px] px-3.5 rounded-lg bg-terracotta hover:bg-terracotta-hover text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <span>Open Orders Queue</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={dismissLiveOrderAlert}
            className="min-h-[38px] px-3 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
