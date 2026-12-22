import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Ban,
  PackageCheck,
  ClipboardClock,
  Info,
  Loader2,
  Lock,
  MapPin,
  MessageCircle,
  RotateCcw,
  Search,
  Scissors,
  ColdChainTruck,
  X,
} from '../components/icons/FarmIcons';
import { EmptyOrdersIllustration } from '../components/icons/UtkalIcons';
import { useAuth } from '../context/AuthContext';
import { B2BOrder, OrderStatus, useOrders } from '../context/OrdersContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatINR } from '../data/products';
import {
  canBuyerCancel,
  getCustomerNextStep,
  getOrderPaymentLabel,
  getOrderProgressIndex,
  ORDER_STATUS_META,
} from '../lib/orderLifecycle';
import { WmContainer, WmSurface } from '../components/ui/WatermelonContainer';

const TRACKING_STAGES: Array<{
  status: OrderStatus;
  label: string;
  shortLabel: string;
  icon: typeof ClipboardClock;
}> = [
  {
    status: 'Pending',
    label: ORDER_STATUS_META.Pending.label,
    shortLabel: ORDER_STATUS_META.Pending.shortLabel,
    icon: ClipboardClock,
  },
  {
    status: 'Harvesting',
    label: ORDER_STATUS_META.Harvesting.label,
    shortLabel: ORDER_STATUS_META.Harvesting.shortLabel,
    icon: Scissors,
  },
  {
    status: 'Dispatched',
    label: ORDER_STATUS_META.Dispatched.label,
    shortLabel: ORDER_STATUS_META.Dispatched.shortLabel,
    icon: ColdChainTruck,
  },
  {
    status: 'Delivered',
    label: ORDER_STATUS_META.Delivered.label,
    shortLabel: ORDER_STATUS_META.Delivered.shortLabel,
    icon: PackageCheck,
  },
];

const CANCEL_REASONS = [
  'Ordered by mistake',
  'Want to change varieties or pack sizes',
  'Delivery timing does not work for me',
  'Other reason',
] as const;

const WHATSAPP_SUPPORT_PHONE = '919861000000';

function getStageIndex(status: OrderStatus): number {
  return getOrderProgressIndex(status);
}

export function OrdersPage() {
  const { user } = useAuth();
  const { myOrders: orders, ordersLoading, cancelOrder } = useOrders();
  const { addItem, openDrawer } = useCart();
  const { showToast } = useToast();
  const [lookup, setLookup] = useState('');

  // 2-step Amazon/Flipkart-style cancel modal state
  const [cancelTarget, setCancelTarget] = useState<B2BOrder | null>(null);
  const [cancelReason, setCancelReason] = useState<string>(CANCEL_REASONS[0]);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');

  const visibleOrders = useMemo(() => {
    const q = lookup.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.orderId.toLowerCase().includes(q) ||
        o.businessName.toLowerCase().includes(q) ||
        o.city.toLowerCase().includes(q) ||
        o.pinCode.includes(q)
    );
  }, [orders, lookup]);

  const handleBuyAgain = (order: B2BOrder) => {
    order.items.forEach((item) => {
      addItem(item.productId, item.packSize, item.quantity);
    });
    openDrawer();
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelError('');
    setCancelling(true);
    try {
      const res = await cancelOrder(cancelTarget.orderId);
      if (!res.ok) {
        setCancelError(res.error || 'Unable to cancel this order.');
        return;
      }
      showToast(`Order ${cancelTarget.orderId} cancelled`);
      setCancelTarget(null);
      setCancelReason(CANCEL_REASONS[0]);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="bg-paper min-h-[calc(100vh-200px)]">
      <section className="border-b border-line bg-stone/50 py-8 sm:py-10">
        <WmContainer className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-forest mb-1.5">
              Order History &amp; Live Cold-Chain Tracking
            </p>
            <h1 className="text-3xl sm:text-4xl font-semibold text-ink">
              My Orders
            </h1>
            <p className="mt-2 text-sm text-muted max-w-xl">
              Track your fresh harvest from our 5:00 AM cut to chilled doorstep
              delivery, cancel before harvest begins, or reorder in one click.
            </p>
          </div>

          {user && (
            <div className="relative w-full md:w-80">
              <Search
                className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={lookup}
                onChange={(e) => setLookup(e.target.value)}
                placeholder="Find by Order ID, city, or PIN..."
                aria-label="Search your orders"
                className="w-full h-10 bg-surface border border-line rounded-lg pl-10 pr-3.5 text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:border-forest"
              />
            </div>
          )}
        </WmContainer>
      </section>

      <WmContainer className="py-8 sm:py-12">
        {!user ? (
          <WmSurface className="p-8 sm:p-12 text-center max-w-xl mx-auto">
            <div className="w-12 h-12 rounded-xl bg-forest-soft text-forest inline-flex items-center justify-center mx-auto mb-4">
              <Lock className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-semibold text-ink">
              Sign in to view your orders
            </h2>
            <p className="mt-2 text-sm text-muted leading-relaxed">
              Your order history is private and protected per account. Sign in
              with your email code or password to track deliveries or manage
              pending orders.
            </p>
            <Link
              to="/login"
              state={{
                from: { pathname: '/orders' },
                reason: 'Sign in to view and manage your Utkal Greens orders.',
              }}
              className="mt-6 inline-flex items-center gap-2 bg-terracotta hover:bg-terracotta-hover text-white text-sm font-bold px-6 py-3 rounded-xl transition-colors"
            >
              <span>Sign in to My Orders</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </WmSurface>
        ) : ordersLoading && orders.length === 0 ? (
          <WmSurface className="p-10 text-center max-w-md mx-auto">
            <Loader2
              className="w-6 h-6 text-forest animate-spin mx-auto mb-3"
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-muted">
              Loading your orders…
            </p>
          </WmSurface>
        ) : orders.length === 0 ? (
          <WmSurface className="p-8 sm:p-12 text-center max-w-xl mx-auto">
            <EmptyOrdersIllustration className="w-24 h-24 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-ink">
              No orders placed yet
            </h2>
            <p className="mt-2 text-sm text-muted leading-relaxed">
              Once you place a home or bulk order through Checkout, it will appear
              here with live harvest &amp; dispatch tracking and 1-click reorder.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 bg-terracotta hover:bg-terracotta-hover text-white text-sm font-semibold px-5 py-3 rounded-lg transition-colors"
              >
                <span>Shop Micro-Greens</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </WmSurface>
        ) : visibleOrders.length === 0 ? (
          <WmSurface className="p-8 text-center max-w-lg mx-auto">
            <p className="text-base font-semibold text-ink">
              No orders matched &ldquo;{lookup.trim()}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => setLookup('')}
              className="mt-3 text-xs font-semibold text-forest underline underline-offset-4 cursor-pointer"
            >
              Show all orders ({orders.length})
            </button>
          </WmSurface>
        ) : (
          <div className="space-y-6">
            {visibleOrders.map((order) => {
              const isCancelled = order.status === 'Cancelled';
              const canSelfCancel = canBuyerCancel(order.status);
              const nextStep = getCustomerNextStep(order.status);
              const isInProgress =
                order.status === 'Harvesting' || order.status === 'Dispatched';
              const activeIdx = getStageIndex(order.status);
              const isSolo =
                (order.orderType ||
                  (order.businessType === 'Personal / Home' ? 'solo' : 'bulk')) ===
                'solo';

              const supportWaUrl = `https://wa.me/${WHATSAPP_SUPPORT_PHONE}?text=${encodeURIComponent(
                `Hi Utkal Greens Support, I need assistance with my order ${order.orderId} (Current status: ${order.status}).`
              )}`;

              return (
                <WmSurface key={order.orderId} className="overflow-hidden">
                  {/* Order Top Header Strip */}
                  <div className="px-5 py-3.5 bg-stone/60 border-b border-line flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
                      <div>
                        <span className="text-muted block text-[10px] uppercase tracking-wider">
                          Order ID
                        </span>
                        <span className="font-mono font-semibold text-ink">
                          {order.orderId}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted block text-[10px] uppercase tracking-wider">
                          Placed On
                        </span>
                        <span className="font-semibold text-ink tabular-nums">
                          {new Date(order.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted block text-[10px] uppercase tracking-wider">
                          Total
                        </span>
                        <span
                          className={`font-semibold tabular-nums ${
                            isCancelled ? 'text-muted line-through' : 'text-ink'
                          }`}
                        >
                          {formatINR(order.totalINR)}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted block text-[10px] uppercase tracking-wider">
                          Payment
                        </span>
                        <span
                          className={`font-semibold ${
                            isCancelled ? 'text-muted' : 'text-forest'
                          }`}
                        >
                          {getOrderPaymentLabel(order.status)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isCancelled && (
                        <span className="px-2 py-0.5 rounded bg-terracotta/12 text-terracotta text-[11px] font-bold">
                          Cancelled
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                          isSolo
                            ? 'bg-forest-soft text-forest'
                            : 'bg-haldi-soft text-haldi'
                        }`}
                      >
                        {isSolo ? 'Home Order' : 'Bulk B2B'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-muted">
                        <MapPin className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                        <span>
                          {order.city}, {order.pinCode}
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Body: Cancelled Notice OR 4-Stage Visual Cold-Chain Tracker */}
                  <div className="p-5 sm:p-6 space-y-6">
                    {isCancelled ? (
                      <div className="rounded-xl bg-stone/60 border border-line px-4 py-3.5 flex items-start gap-3 text-xs sm:text-sm">
                        <Ban
                          className="w-4 h-4 text-terracotta shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="font-bold text-ink">
                            {order.cancelledFrom === 'Harvesting' ? 'Cancelled during harvest'
                              : order.cancelledFrom === 'Received' ? 'Cancelled before harvest' : 'Order cancelled'}
                          </p>
                          <p className="text-xs text-muted mt-0.5">
                            Nothing is payable. You can reorder these exact items
                            anytime below.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                          <p className="text-xs font-semibold text-forest">
                            Status: {ORDER_STATUS_META[order.status].label}
                          </p>
                          {canSelfCancel && (
                            <span className="text-[11px] text-muted">
                              Free cancellation available before 5:00 AM harvest cut
                            </span>
                          )}
                        </div>

                        <div className="relative">
                          <div
                            className="absolute top-[18px] left-[12.5%] right-[12.5%] h-0.5 bg-line"
                            aria-hidden="true"
                          >
                            <div
                              className="h-full bg-forest transition-[width] duration-300"
                              style={{
                                width: `${Math.round((activeIdx / (TRACKING_STAGES.length - 1)) * 100)}%`,
                              }}
                            />
                          </div>
                          <div className="grid grid-cols-4 gap-2 relative z-10">
                            {TRACKING_STAGES.map((stage, idx) => {
                              const Icon = stage.icon;
                              const reached = idx <= activeIdx;
                              const isCurrent = idx === activeIdx;
                              return (
                                <div
                                  key={stage.status}
                                  className="flex flex-col items-center text-center relative"
                                >
                                  <div
                                    className={`w-9 h-9 rounded-full flex items-center justify-center border transition-colors ${
                                      reached
                                        ? 'bg-forest text-white border-forest'
                                        : 'bg-paper text-muted border-line'
                                    } ${isCurrent ? 'ring-4 ring-forest/15' : ''}`}
                                  >
                                    <Icon className="w-4 h-4" aria-hidden="true" />
                                  </div>
                                  <span
                                    className={`mt-2 text-[11px] sm:text-xs font-semibold leading-tight ${
                                      reached ? 'text-ink' : 'text-muted'
                                    }`}
                                  >
                                    <span className="sm:hidden">{stage.shortLabel}</span>
                                    <span className="hidden sm:inline">{stage.label}</span>
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="mt-4 rounded-xl bg-forest-soft/45 border border-forest/15 px-4 py-3 flex items-start gap-2.5">
                          <Info
                            className="w-4 h-4 text-forest shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <div className="text-xs">
                            <p className="font-semibold text-forest">
                              {nextStep.title}
                            </p>
                            <p className="text-muted mt-0.5 leading-relaxed">
                              {nextStep.detail}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Items & Action Row (Buy Again + Subtle Cancel / Support) */}
                    <div className="pt-5 border-t border-line flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <ul className="space-y-1.5 text-sm">
                        {order.items.map((item, idx) => (
                          <li
                            key={`${item.productId}-${item.packSize}-${idx}`}
                            className="flex items-center gap-2 text-ink"
                          >
                            <span className="font-semibold">{item.productName}</span>
                            <span className="text-xs text-muted tabular-nums">
                              ({item.packSize} × {item.quantity}) —{' '}
                              {formatINR(item.unitPriceINR * item.quantity)}
                            </span>
                          </li>
                        ))}
                      </ul>

                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        {canSelfCancel && (
                          <button
                            type="button"
                            onClick={() => {
                              setCancelTarget(order);
                              setCancelError('');
                              setCancelReason(CANCEL_REASONS[0]);
                            }}
                            className="inline-flex items-center justify-center gap-1.5 border border-line bg-paper hover:border-terracotta text-muted hover:text-terracotta text-xs sm:text-sm font-semibold px-4 min-h-[42px] rounded-lg transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Cancel Order</span>
                          </button>
                        )}

                        {isInProgress && (
                          <a
                            href={supportWaUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1.5 border border-line bg-paper hover:border-forest text-muted hover:text-forest text-xs font-semibold px-3.5 min-h-[42px] rounded-lg transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Need Help?</span>
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() => handleBuyAgain(order)}
                          className="inline-flex items-center justify-center gap-2 bg-terracotta hover:bg-terracotta-hover text-white text-xs sm:text-sm font-semibold px-5 min-h-[42px] rounded-lg transition-colors cursor-pointer active:scale-[0.98]"
                        >
                          <RotateCcw className="w-4 h-4" aria-hidden="true" />
                          <span>{isCancelled ? 'Order Again' : 'Buy Again'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </WmSurface>
              );
            })}
          </div>
        )}
      </WmContainer>

      {/* 2-STEP AMAZON/FLIPKART-STYLE CANCEL CONFIRMATION MODAL */}
      {cancelTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-modal-title"
          className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-surface border border-line rounded-2xl max-w-md w-full p-6 shadow-[0_20px_50px_rgba(26,31,28,0.25)]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 text-terracotta">
                <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                <h2
                  id="cancel-modal-title"
                  className="text-lg font-bold text-ink"
                >
                  Cancel Order {cancelTarget.orderId}?
                </h2>
              </div>
              <button
                type="button"
                onClick={() => !cancelling && setCancelTarget(null)}
                aria-label="Close modal"
                className="p-1 text-muted hover:text-ink cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="mt-2 text-xs sm:text-sm text-muted leading-relaxed">
              Total{' '}
              <strong className="text-ink tabular-nums">
                {formatINR(cancelTarget.totalINR)}
              </strong>
              . Because this order hasn&apos;t entered our 5:00 AM harvest cut yet,
              you can cancel it immediately at no charge. No online payment has
              been collected.
            </p>

            <div className="mt-4 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">
                Select a reason
              </p>
              {CANCEL_REASONS.map((reason) => (
                <label
                  key={reason}
                  className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-xs sm:text-sm cursor-pointer transition-colors ${
                    cancelReason === reason
                      ? 'bg-forest-soft/55 border-forest text-ink font-semibold'
                      : 'bg-paper border-line text-muted hover:border-forest/40'
                  }`}
                >
                  <input
                    type="radio"
                    name="cancel-reason"
                    value={reason}
                    checked={cancelReason === reason}
                    onChange={() => setCancelReason(reason)}
                    className="accent-forest"
                  />
                  <span>{reason}</span>
                </label>
              ))}
            </div>

            {cancelError && (
              <p className="mt-3 text-xs font-semibold text-terracotta bg-terracotta/10 border border-terracotta/25 rounded-lg px-3 py-2">
                {cancelError}
              </p>
            )}

            <div className="mt-6 flex flex-col-reverse sm:flex-row gap-2.5">
              <button
                type="button"
                disabled={cancelling}
                onClick={() => setCancelTarget(null)}
                className="flex-1 min-h-[44px] px-4 rounded-xl border border-line bg-paper hover:border-forest text-ink text-sm font-semibold transition-colors cursor-pointer"
              >
                Keep Order
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={() => void handleConfirmCancel()}
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-terracotta hover:bg-terracotta-hover disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {cancelling && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Confirm Cancellation</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
