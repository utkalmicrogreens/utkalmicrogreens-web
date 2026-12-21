import { Link } from 'react-router-dom';
import { ArrowRight, Sprout } from '../components/icons/FarmIcons';
import { usePageMeta } from '../hooks/usePageMeta';
import { WmContainer } from '../components/ui/WatermelonContainer';

export function NotFoundPage() {
  usePageMeta({
    title: 'Page Not Found (404) | Utkal Microgreens',
    description: 'The requested page could not be found on Utkal Microgreens.',
    noIndex: true,
  });

  return (
    <WmContainer className="py-20 sm:py-28 text-center max-w-xl">
      <div className="w-14 h-14 rounded-2xl bg-forest-soft text-forest inline-flex items-center justify-center mx-auto mb-5">
        <Sprout className="w-7 h-7" aria-hidden="true" />
      </div>
      <p className="text-xs font-bold uppercase tracking-wider text-forest">
        404 · Page Not Found
      </p>
      <h1 className="mt-2 text-3xl sm:text-4xl font-bold text-ink">
        We couldn&apos;t find that page
      </h1>
      <p className="mt-3 text-sm sm:text-base text-muted leading-relaxed">
        This link may be outdated or the microgreen variety may have moved.
        Browse today&apos;s live harvest or head back to the homepage.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 bg-terracotta hover:bg-terracotta-hover text-white font-semibold text-sm px-6 py-3 rounded-lg transition-colors"
        >
          <span>Shop Today&apos;s Harvest</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-2 border border-line bg-surface hover:border-forest text-ink font-semibold text-sm px-5 py-3 rounded-lg transition-colors"
        >
          <span>Back to Home</span>
        </Link>
      </div>
    </WmContainer>
  );
}
