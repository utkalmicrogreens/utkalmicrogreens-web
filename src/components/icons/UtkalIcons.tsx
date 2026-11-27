interface IconProps {
  className?: string;
}

/** 1. 5:00 AM Fresh Cut-to-Order Duotone SVG */
export function HarvestCutIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="16" cy="16" r="14" fill="var(--color-forest-soft)" />
      {/* Sun rise dot */}
      <circle cx="22.5" cy="9.5" r="2.6" fill="var(--color-haldi)" opacity="0.9" />
      {/* Twin micro-green shoots */}
      <path
        d="M16 24V13"
        stroke="var(--color-forest)"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M16 15.5C11.5 15.5 8.5 12.6 8.5 8.5C12.8 8.5 16 11.4 16 15.5Z"
        fill="var(--color-forest)"
        fillOpacity="0.18"
        stroke="var(--color-forest)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M16 14C19.8 14 22.8 11.5 22.8 8C19 8 16 10.6 16 14Z"
        fill="var(--color-forest)"
        fillOpacity="0.28"
        stroke="var(--color-forest)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M11 24H21"
        stroke="var(--color-forest)"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** 2. 2°C–4°C Cold-Chain Insulated Box Duotone SVG */
export function ColdChainBoxIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="28"
        height="28"
        rx="14"
        fill="var(--color-forest-soft)"
      />
      {/* Insulated crate */}
      <rect
        x="7.5"
        y="10.5"
        width="17"
        height="13"
        rx="2.5"
        fill="#ffffff"
        stroke="var(--color-forest)"
        strokeWidth="1.8"
      />
      <path
        d="M7.5 14.5H24.5"
        stroke="var(--color-forest)"
        strokeWidth="1.6"
      />
      {/* Crisp frost / chill star */}
      <path
        d="M16 16.5V21.5M13.8 17.8L18.2 20.2M18.2 17.8L13.8 20.2"
        stroke="var(--color-forest)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Top temperature indicator pill */}
      <circle cx="22.5" cy="9.5" r="2.4" fill="var(--color-terracotta)" opacity="0.88" />
    </svg>
  );
}

/** 3. Zero-Pesticide RO Water & Pure Leaf Duotone SVG */
export function ZeroPesticideLeafIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="16" cy="16" r="14" fill="var(--color-forest-soft)" />
      <path
        d="M16 7.5C16 7.5 9.5 14 9.5 18.8C9.5 22.4 12.4 25 16 25C19.6 25 22.5 22.4 22.5 18.8C22.5 14 16 7.5 16 7.5Z"
        fill="#ffffff"
        stroke="var(--color-forest)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M16 14V21.5M16 18.2C14.2 18.2 13 17 13 15.2M16 17.2C17.8 17.2 19 16 19 14.4"
        stroke="var(--color-forest)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** 4. Utkal Freshness Assured Scalloped Seal Duotone SVG */
export function FreshnessAssuredIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="16" cy="16" r="14" fill="var(--color-haldi-soft)" />
      <path
        d="M16 6.5L18.4 8.6L21.5 8.4L22.6 11.4L25.2 13L24.5 16L25.2 19L22.6 20.6L21.5 23.6L18.4 23.4L16 25.5L13.6 23.4L10.5 23.6L9.4 20.6L6.8 19L7.5 16L6.8 13L9.4 11.4L10.5 8.4L13.6 8.6L16 6.5Z"
        fill="var(--color-forest)"
        fillOpacity="0.14"
        stroke="var(--color-forest)"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M12.2 16.2L14.8 18.7L20 13.5"
        stroke="var(--color-forest)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** 5. Circular Neo-Editorial Odisha Heritage Stamp SVG */
export function UtkalHeritageStamp({ className = 'w-20 h-20' }: IconProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      className={className}
      aria-label="Utkal Greens Odisha · Cut Fresh 5 AM"
      role="img"
    >
      <defs>
        <path
          id="ug-stamp-circle"
          d="M 50, 50 m -36, 0 a 36,36 0 1,1 72,0 a 36,36 0 1,1 -72,0"
        />
      </defs>
      <circle
        cx="50"
        cy="50"
        r="47"
        fill="var(--color-paper)"
        stroke="var(--color-forest)"
        strokeWidth="1.4"
        strokeDasharray="3 2.5"
      />
      <circle
        cx="50"
        cy="50"
        r="26"
        fill="var(--color-forest-soft)"
        stroke="var(--color-forest)"
        strokeWidth="1.2"
      />
      <text
        fill="var(--color-forest)"
        fontSize="8.3"
        fontWeight="700"
        letterSpacing="2.2"
      >
        <textPath href="#ug-stamp-circle" startOffset="0%">
          UTKAL GREENS · ODISHA · 5 AM CUT ·
        </textPath>
      </text>
      {/* Center botanical sprout */}
      <path
        d="M50 62V45"
        stroke="var(--color-forest)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M50 49C44.5 49 41 45.5 41 40.5C46 40.5 50 44 50 49Z"
        fill="var(--color-forest)"
        fillOpacity="0.22"
        stroke="var(--color-forest)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M50 47C55 47 58.5 43.8 58.5 39C53.8 39 50 42.3 50 47Z"
        fill="var(--color-forest)"
        fillOpacity="0.34"
        stroke="var(--color-forest)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** 6. Editorial Empty Harvest Bag Illustration SVG */
export function EmptyHarvestBagIllustration({ className = 'w-24 h-24' }: IconProps) {
  return (
    <svg
      viewBox="0 0 96 96"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="48" cy="50" r="38" fill="var(--color-forest-soft)" />
      {/* Sprout peeking out */}
      <path
        d="M48 36V22"
        stroke="var(--color-forest)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M48 27C42.5 27 39 23.5 39 18.5C44 18.5 48 22 48 27Z"
        fill="var(--color-haldi-soft)"
        stroke="var(--color-forest)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M48 25C53 25 56.5 21.8 56.5 17C51.8 17 48 20.3 48 25Z"
        fill="var(--color-forest)"
        fillOpacity="0.22"
        stroke="var(--color-forest)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Produce punnet / bag */}
      <path
        d="M27 36H69L65 72C64.7 74.3 62.8 76 60.5 76H35.5C33.2 76 31.3 74.3 31 72L27 36Z"
        fill="#ffffff"
        stroke="var(--color-forest)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M36 36C36 30 41.4 26 48 26C54.6 26 60 30 60 36"
        stroke="var(--color-forest)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Vent lines on punnet */}
      <path
        d="M39 50H57M42 58H54"
        stroke="var(--color-line)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** 7. Editorial Empty Orders Parcel Illustration SVG */
export function EmptyOrdersIllustration({ className = 'w-24 h-24' }: IconProps) {
  return (
    <svg
      viewBox="0 0 96 96"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="48" cy="50" r="38" fill="var(--color-haldi-soft)" />
      {/* Chilled farm box */}
      <rect
        x="22"
        y="34"
        width="52"
        height="38"
        rx="6"
        fill="#ffffff"
        stroke="var(--color-forest)"
        strokeWidth="2"
      />
      <path
        d="M22 45H74"
        stroke="var(--color-forest)"
        strokeWidth="1.8"
      />
      <path
        d="M41 34V45H55V34"
        fill="var(--color-forest-soft)"
        stroke="var(--color-forest)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Small leaf emblem on box */}
      <path
        d="M48 63V53M48 56C44.5 56 42.5 53.8 42.5 50.8C45.8 50.8 48 53 48 56Z"
        stroke="var(--color-forest)"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="66" cy="28" r="5" fill="var(--color-terracotta)" opacity="0.2" />
    </svg>
  );
}
