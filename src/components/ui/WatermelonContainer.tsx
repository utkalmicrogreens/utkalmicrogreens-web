import React from 'react';

/**
 * Watermelon UI (ui.watermelon.sh) inspired container primitives:
 * Clean hairline borders, layered surface elevation, consistent max-width
 * boundaries, and accessible focus/hover states.
 */

interface WmProps {
  children: React.ReactNode;
  className?: string;
}

export function WmContainer({ children, className = '' }: WmProps) {
  return (
    <div className={`max-w-7xl mx-auto px-5 sm:px-8 ${className}`}>
      {children}
    </div>
  );
}

export function WmSection({
  children,
  className = '',
}: WmProps) {
  return (
    <section className={`py-16 sm:py-24 ${className}`}>
      {children}
    </section>
  );
}

export function WmSurface({ children, className = '' }: WmProps) {
  return (
    <div
      className={`bg-surface border border-line rounded-xl shadow-[0_1px_2px_rgba(26,31,28,0.04)] ${className}`}
    >
      {children}
    </div>
  );
}

export function WmCard({ children, className = '' }: WmProps) {
  return (
    <article
      className={`bg-surface border border-line rounded-xl shadow-[0_1px_3px_rgba(26,31,28,0.05)] transition-[transform,border-color,box-shadow] duration-200 hover:border-forest/45 hover:shadow-[0_8px_24px_rgba(26,31,28,0.07)] ${className}`}
    >
      {children}
    </article>
  );
}
