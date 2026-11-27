interface PaymentBadgesProps {
  compact?: boolean;
  className?: string;
}

export function PaymentBadges({
  compact = false,
  className = '',
}: PaymentBadgesProps) {
  const pillClass = compact
    ? 'inline-flex items-center justify-center h-6 px-2 rounded border border-line bg-surface'
    : 'inline-flex items-center justify-center h-7 px-2.5 rounded-md border border-line bg-surface';

  return (
    <div
      className={`flex flex-wrap items-center gap-1.5 ${className}`}
      aria-label="Accepted Indian payment methods"
    >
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

      {/* RuPay */}
      <span className={pillClass} title="RuPay">
        <svg viewBox="0 0 56 16" className="h-3.5 w-auto" aria-label="RuPay" role="img">
          <text
            x="1"
            y="12.5"
            fill="var(--color-ink)"
            fontSize="11"
            fontWeight="800"
            fontFamily="system-ui, sans-serif"
          >
            RuPay
          </text>
          <path d="M46 3.5L52 8L46 12.5Z" fill="var(--color-terracotta)" />
        </svg>
      </span>

      {/* Visa */}
      <span className={pillClass} title="Visa">
        <svg viewBox="0 0 38 16" className="h-3.5 w-auto" aria-label="Visa" role="img">
          <text
            x="2"
            y="12.5"
            fill="var(--color-ink)"
            fontSize="11.5"
            fontWeight="800"
            fontStyle="italic"
            fontFamily="system-ui, sans-serif"
            letterSpacing="0.6"
          >
            VISA
          </text>
        </svg>
      </span>

      {/* Mastercard */}
      <span className={pillClass} title="Mastercard">
        <svg viewBox="0 0 28 16" className="h-3.5 w-auto" aria-label="Mastercard" role="img">
          <circle cx="10" cy="8" r="5.5" fill="var(--color-terracotta)" fillOpacity="0.9" />
          <circle cx="18" cy="8" r="5.5" fill="var(--color-haldi)" fillOpacity="0.85" />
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
