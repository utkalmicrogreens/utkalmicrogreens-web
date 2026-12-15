interface PaymentBadgesProps {
  compact?: boolean;
  className?: string;
  /** Small label shown before the badges, e.g. "Pay on delivery via". */
  caption?: string;
}

/**
 * Checkout is an order request with payment on delivery (see
 * `CHECKOUT_PAYMENT_MODEL`), so the badges intentionally show UPI and cash
 * instead of online card networks.
 */
export function PaymentBadges({
  compact = false,
  className = '',
  caption,
}: PaymentBadgesProps) {
  const pillClass = compact
    ? 'inline-flex items-center justify-center h-6 px-2 rounded border border-line bg-surface'
    : 'inline-flex items-center justify-center h-7 px-2.5 rounded-md border border-line bg-surface';

  return (
    <div
      className={`flex flex-wrap items-center gap-1.5 ${className}`}
      aria-label={
        caption
          ? `${caption} UPI or cash, 0% GST invoice`
          : 'Pay on delivery by UPI or cash'
      }
    >
      {caption && (
        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">
          {caption}
        </span>
      )}

      {/* UPI */}
      <span className={pillClass} title="Unified Payments Interface (UPI)">
        <svg viewBox="0 0 46 16" className="h-3.5 w-auto" aria-label="UPI" role="img">
          <text
            x="1"
            y="12.5"
            fill="var(--color-ink)"
            fontSize="11.5"
            fontWeight="800"
            fontFamily="system-ui, sans-serif"
            letterSpacing="0.5"
          >
            UPI
          </text>
          <path d="M31 3L36 8L31 13" fill="none" stroke="var(--color-forest)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M36.5 3L41.5 8L36.5 13" fill="none" stroke="var(--color-terracotta)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>

      {/* Cash */}
      <span className={pillClass} title="Cash on delivery">
        <svg viewBox="0 0 46 16" className="h-3.5 w-auto" aria-label="Cash" role="img">
          <text
            x="1"
            y="12.5"
            fill="var(--color-ink)"
            fontSize="11"
            fontWeight="800"
            fontFamily="system-ui, sans-serif"
            letterSpacing="0.3"
          >
            ₹ CASH
          </text>
        </svg>
      </span>

      {/* 0% GST Verified */}
      <span
        className={`${
          compact ? 'h-6 px-2 text-[10px]' : 'h-7 px-2.5 text-[11px]'
        } inline-flex items-center rounded-md bg-forest-soft border border-forest/15 text-forest font-semibold whitespace-nowrap`}
      >
        0% GST · Invoice
      </span>
    </div>
  );
}
