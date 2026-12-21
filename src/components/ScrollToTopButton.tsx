import { useEffect, useState } from 'react';
import { ArrowUp } from './icons/FarmIcons';

export function ScrollToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 480);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Scroll back to top"
      title="Back to top"
      className="fixed bottom-20 md:bottom-16 right-4 md:right-6 z-30 w-10 h-10 rounded-full bg-surface border border-line hover:border-forest text-ink hover:text-forest shadow-[0_6px_18px_rgba(26,31,28,0.12)] inline-flex items-center justify-center transition-all cursor-pointer active:scale-95 ug-fade-up"
    >
      <ArrowUp className="w-4 h-4" aria-hidden="true" />
    </button>
  );
}
