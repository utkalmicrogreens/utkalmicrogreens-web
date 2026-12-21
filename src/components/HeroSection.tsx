import { ArrowRight, Check, Leaf } from './icons/FarmIcons';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const TRUST_POINTS = [
  'No login to add to cart',
  '0% GST on fresh produce',
  '100 g to 1 kg packs',
];

const HERO_SLIDES = [
  {
    src: '/images/carousel-gym.webp',
    height: 805,
    alt: 'Fresh microgreens served with a smoothie and meal-prep bowl',
  },
  {
    src: '/images/carousel-kitchen.webp',
    height: 805,
    alt: 'Chef finishing a dish with fresh microgreens',
  },
  {
    src: '/images/carousel-farm.webp',
    height: 669,
    alt: 'Illustration of microgreens on indoor growing racks',
  },
];

/** Full-bleed, green-blended storefront hero. Uses the local gym image so it works in Vite. */
export function HeroSection({ headline, subtext }: { headline?: string; subtext?: string }) {
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setSlide((current) => (current + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [paused]);

  return (
    <section className="ug-blended-hero relative isolate flex overflow-hidden bg-forest-hero text-white">
      {/* Replace these local photos with final campaign photography when ready. */}
      <img
        key={HERO_SLIDES[slide].src}
        src={HERO_SLIDES[slide].src}
        alt={HERO_SLIDES[slide].alt}
        width={1200}
        height={HERO_SLIDES[slide].height}
        fetchPriority="high"
        loading="eager"
        decoding="async"
        className="ug-blended-hero__image absolute inset-0 -z-20 h-full w-full object-cover object-[62%_center]"
      />
      <div aria-hidden="true" className="ug-blended-hero__shade absolute inset-0 -z-10" />

      <div className="mx-auto flex w-full max-w-7xl items-center px-5 py-9 sm:px-8 sm:py-10 lg:py-12">
        <div className="ug-hero-copy max-w-[520px]">
          <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.19em] text-[#c8e7d4] sm:text-xs sm:tracking-[0.22em]">
            <Leaf className="h-4 w-4 shrink-0" aria-hidden="true" />
            Grown in Odisha <span aria-hidden="true">·</span> Dispatched chilled across India
          </p>

          <h1 className="mt-4 text-[clamp(2.25rem,4.2vw,3.5rem)] font-semibold leading-[1.04] tracking-[-0.04em] text-white">
            {headline || 'Micro-greens grown to order for gyms, cafés, and kitchens across India.'}
          </h1>

          <p className="mt-4 max-w-[500px] text-sm leading-relaxed text-[#e0eee5] sm:text-base">
            {subtext || 'Cut-to-order shoots harvested in 5–12 days and packed dry at 2°C–4°C. Supplied in 100 g, 500 g, and 1 kg packs across India.'}
          </p>

          <ul className="mt-4 flex max-w-xl flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-[#e7f1e9] sm:text-[13px]">
            {TRUST_POINTS.map((point) => (
              <li key={point} className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-[#a9d8b8]" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to="/shop"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-forest-hero shadow-lg transition hover:bg-[#e9f4ec] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              Shop Micro-Greens <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/gyms-and-kitchens"
              className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/65 px-6 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              Bulk orders
            </Link>
          </div>

          <div className="mt-4 flex items-center gap-2" role="group" aria-label="Choose hero image">
            {HERO_SLIDES.map((item, index) => (
              <button
                key={item.src}
                type="button"
                onClick={() => setSlide(index)}
                aria-label={`Show hero image ${index + 1} of ${HERO_SLIDES.length}`}
                aria-pressed={slide === index}
                className="flex min-h-6 min-w-6 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
              >
                <span aria-hidden="true" className={`h-2 rounded-full transition-[width,background-color] ${slide === index ? 'w-7 bg-white' : 'w-2 bg-white/50'}`} />
              </button>
            ))}
            <button type="button" onClick={() => setPaused(!paused)}
              className="min-h-6 px-2 text-xs text-white underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
              {paused ? 'Play' : 'Pause'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
