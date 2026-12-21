import { useEffect } from 'react';
import {
  MapPin,
  MessageCircle,
  Package,
  Printer,
  Truck,
  User,
  X,
} from '../icons/FarmIcons';
import { B2BOrder, OrderStatus } from '../../context/OrdersContext';
import { ORDER_STATUS_META } from '../../lib/orderLifecycle';
import { formatINR } from '../../data/products';

interface OrderDetailDrawerProps {
  order: B2BOrder | null;
  canViewPricing: boolean;
  statusSaving?: boolean;
  /** Forward transitions allowed for the signed-in role. */
  allowedStatuses: OrderStatus[];
  onClose: () => void;
  onStatusChange: (orderId: string, status: OrderStatus) => void;
}

export function buildWhatsAppOrderLink(order: B2BOrder): string {
  const itemSummary = order.items
    .map((i) => `${i.productName} (${i.packSize} x ${i.quantity})`)
    .join(', ');
  const text = [
    `Hello ${order.contactName || order.businessName},`,
    `Update from Utkal Greens on Order ${order.orderId}:`,
    `Status: ${order.status}`,
    `Items: ${itemSummary}`,
    `Delivery: ${order.city}, ${order.state} - ${order.pinCode}`,
    `Thank you for ordering fresh micro-greens from Utkal Greens!`,
  ].join('\n');
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function printOrderDocument(order: B2BOrder, includePrices: boolean) {
  const win = window.open('', '_blank', 'width=820,height=900');
  if (!win) return;

  const rowsHtml = order.items
    .map(
      (i) => `
      <tr>
        <td style="padding:10px 8px;border-bottom:1px solid #e5e0d5;">${i.productName}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #e5e0d5;">${i.packSize}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #e5e0d5;text-align:right;">${i.quantity}</td>
        ${
          includePrices
            ? `<td style="padding:10px 8px;border-bottom:1px solid #e5e0d5;text-align:right;">${formatINR(
                i.unitPriceINR
              )}</td>
               <td style="padding:10px 8px;border-bottom:1px solid #e5e0d5;text-align:right;font-weight:600;">${formatINR(
                 i.unitPriceINR * i.quantity
               )}</td>`
            : ''
        }
      </tr>`
    )
    .join('');

  win.document.write(`<!DOCTYPE html>
<html>
<head>
  <title>${includePrices ? 'Tax Invoice' : 'Packing Slip'} — ${order.orderId}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #1a1f1c; padding: 32px; max-width: 760px; margin: 0 auto; }
    h1 { margin: 0 0 4px; color: #1b4332; font-size: 22px; }
    .meta { font-size: 13px; color: #535d56; margin-bottom: 24px; }
    .grid { display: flex; justify-content: space-between; gap: 24px; margin-bottom: 24px; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th { text-align: left; padding: 10px 8px; border-bottom: 2px solid #1b4332; font-size: 11px; text-transform: uppercase; color: #535d56; }
    .total { margin-top: 20px; text-align: right; font-size: 16px; }
    .note { margin-top: 28px; padding-top: 14px; border-top: 1px solid #e5e0d5; font-size: 12px; color: #535d56; }
  </style>
</head>
<body>
  <h1>Utkal Greens</h1>
  <div class="meta">Bhubaneswar, Odisha · Cut-to-Order Fresh Micro-Greens · Cold-Chain 2°C–4°C</div>
  <div class="grid">
    <div>
      <strong>${includePrices ? 'Bill / Ship To:' : 'Deliver To:'}</strong><br/>
      ${order.businessName} (${order.businessType})<br/>
      Attn: ${order.contactName}<br/>
      ${order.city}, ${order.state} — ${order.pinCode}
    </div>
    <div style="text-align:right;">
      <strong>${includePrices ? 'Invoice / Order ID:' : 'Packing Slip ID:'}</strong> ${order.orderId}<br/>
      <strong>Date:</strong> ${new Date(order.createdAt).toLocaleDateString('en-IN')}<br/>
      <strong>Schedule:</strong> ${order.schedule}<br/>
      <strong>Status:</strong> ${order.status}
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Variety</th>
        <th>Pack Size</th>
        <th style="text-align:right;">Qty</th>
        ${
          includePrices
            ? '<th style="text-align:right;">Unit Price</th><th style="text-align:right;">Amount</th>'
            : ''
        }
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  ${
    includePrices
      ? `<div class="total">
           <div style="font-size:12px;color:#535d56;">GST (Fresh Agricultural Produce): 0% (Exempt)</div>
           <div style="font-weight:700;margin-top:4px;">Grand Total: ${formatINR(order.totalINR)}</div>
         </div>`
      : ''
  }
  <div class="note">Keep refrigerated at 2°C–4°C inside vented punnets. Harvested dry — rinse lightly just before serving.</div>
  <script>window.onload = () => window.print();</script>
</body>
</html>`);
  win.document.close();
}

export function OrderDetailDrawer({
  order,
  canViewPricing,
  statusSaving,
  allowedStatuses,
  onClose,
  onStatusChange,
}: OrderDetailDrawerProps) {
  useEffect(() => {
    if (!order) return;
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
  }, [order?.orderId, onClose]);

  if (!order) return null;

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-label={`Order details for ${order.orderId}`}
    >
      <div
        onClick={onClose}
        className="absolute inset-0 bg-ink/45 backdrop-blur-[1px]"
      />

      <aside className="absolute top-0 right-0 h-full w-full max-w-lg bg-paper border-l border-line shadow-2xl flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 bg-surface border-b border-line flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-forest">
              {(order.orderType ||
                (order.businessType === 'Personal / Home' ? 'solo' : 'bulk')) ===
              'solo'
                ? 'Solo / Home Order'
                : 'Bulk / B2B Order'}
            </p>
            <h2 className="text-lg font-semibold text-ink font-mono">
              {order.orderId}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order details"
            className="w-9 h-9 rounded-lg border border-line bg-paper inline-flex items-center justify-center text-ink hover:border-forest cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm">
          {/* Status Control */}
          <div className="p-4 rounded-xl bg-surface border border-line">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-muted">
                <Truck className="w-4 h-4 text-forest" aria-hidden="true" />
                <span>Fulfillment Status</span>
              </div>
              <select
                value={order.status}
                disabled={statusSaving || allowedStatuses.length === 0}
                onChange={(e) =>
                  onStatusChange(order.orderId, e.target.value as OrderStatus)
                }
                aria-label="Update order status"
                className="h-9 py-0 bg-paper border border-line rounded-lg px-3 text-xs font-semibold text-ink focus:outline-none focus:border-forest disabled:opacity-70"
              >
                <option value={order.status}>
                  {ORDER_STATUS_META[order.status].label}
                </option>
                {allowedStatuses
                  .filter((status) => status !== order.status)
                  .map((status) => (
                    <option key={status} value={status}>
                      {ORDER_STATUS_META[status].label}
                    </option>
                  ))}
              </select>
            </div>
            <p className="mt-2 text-[11px] text-muted leading-relaxed">
              {allowedStatuses.length === 0
                ? `${ORDER_STATUS_META[order.status].label} is final — no further status changes are allowed.`
                : ORDER_STATUS_META[order.status].staffHint}
            </p>
          </div>

          {/* Buyer & Delivery Info */}
          <div className="p-4 rounded-xl bg-surface border border-line space-y-3">
            <div className="flex items-start gap-2.5">
              <User className="w-4 h-4 text-forest shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold text-ink">{order.businessName}</p>
                <p className="text-xs text-muted">
                  {order.contactName} · {order.businessType}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 pt-2.5 border-t border-line">
              <MapPin className="w-4 h-4 text-forest shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs text-muted">
                <p className="text-ink font-medium">
                  {order.city}, {order.state} — {order.pinCode}
                </p>
                <p className="mt-0.5">{order.schedule}</p>
              </div>
            </div>
          </div>

          {/* Line Items */}
          <div className="p-4 rounded-xl bg-surface border border-line">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted mb-3">
              <Package className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
              <span>Harvest &amp; Pack Breakdown</span>
            </div>

            <ul className="divide-y divide-line">
              {order.items.map((item, idx) => (
                <li
                  key={`${item.productId}-${item.packSize}-${idx}`}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-semibold text-ink">{item.productName}</p>
                    <p className="text-xs text-muted tabular-nums">
                      {item.packSize} × {item.quantity}
                      {canViewPricing ? ` · ${formatINR(item.unitPriceINR)} each` : ''}
                    </p>
                  </div>
                  {canViewPricing && (
                    <span className="font-semibold text-ink tabular-nums">
                      {formatINR(item.unitPriceINR * item.quantity)}
                    </span>
                  )}
                </li>
              ))}
            </ul>

            {canViewPricing && (
              <div className="mt-3 pt-3 border-t border-line flex items-baseline justify-between">
                <span className="text-xs font-semibold text-muted">
                  Total (0% GST)
                </span>
                <span className="text-xl font-semibold text-ink tabular-nums">
                  {formatINR(order.totalINR)}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions: WhatsApp + Print Invoice / Packing Slip */}
        <div className="px-5 py-4 bg-surface border-t border-line flex flex-wrap items-center gap-2.5 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <a
            href={buildWhatsAppOrderLink(order)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-forest hover:bg-forest-dark text-white text-xs sm:text-sm font-semibold transition-colors"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            <span>WhatsApp Notify</span>
          </a>

          <button
            type="button"
            onClick={() => printOrderDocument(order, canViewPricing)}
            className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg border border-line bg-paper hover:border-forest text-ink text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4 text-forest" aria-hidden="true" />
            <span>{canViewPricing ? 'Print Invoice' : 'Packing Slip'}</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
