import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from './icons/FarmIcons';
import { WmSurface } from './ui/WatermelonContainer';

interface Slide {
  src: string;
  alt: string;
  caption: string;
  detail: string;
  tag: string;
}

const SLIDES: Slide[] = [
  {
    src: '/images/carousel-farm.webp',
    alt: 'Indoor vertical microgreen farm racks with sunflower and pea shoot trays',
    tag: 'Indoor Farm · Odisha',
    caption: 'Controlled indoor racks',
    detail:
      'Coco-peat trays grown under full-spectrum LEDs with RO water and zero synthetic pesticides.',
  },
  {
    src: '/images/carousel-gym.webp',
    alt: 'Broccoli and sunflower microgreens beside a post-workout smoothie and meal-prep bowl',
    tag: 'Gyms & Daily Nutrition',
    caption: 'Ready for smoothies and macro bowls',
    detail:
      'Broccoli, sunflower, and wheatgrass harvested young for dense nutrition and crisp texture.',
  },
  {
    src: '/images/carousel-kitchen.webp',
    alt: 'Chef plating crimson radish and red amaranth microgreens onto a restaurant dish',
    tag: 'Cafés & Kitchens',
    caption: 'Crisp finish for commercial kitchens',
    detail:
      'Crimson radish and red amaranth cut dry for bright colour, clean crunch, and zero sogginess.',
  },
  {
    src: '/images/carousel-pack.webp',
    alt: 'Cut microgreens packed in vented punnets and 500g wholesale trays',
    tag: '2°C–4°C Cold Chain',
    caption: 'Dispatched chilled across India',
    detail:
      'Vented 100 g trial punnets, 500 g kitchen packs, and 1 kg bulk trays sealed for 6–10 day freshness.',
  },
];

export function HomeCarousel() {
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hoverOrFocusPaused, setHoverOrFocusPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const isPaused = userPaused || hoverOrFocusPaused;

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % SLIDES.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const prev = () => setIndex((i) => (i - 1 + SLIDES.length) % SLIDES.length);
  const next = () => setIndex((i) => (i + 1) % SLIDES.length);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    setHoverOrFocusPaused(true);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    if (delta > 40) prev();
    else if (delta < -40) next();
    touchStartX.current = null;
    setHoverOrFocusPaused(false);
  };

  return (
    <WmSurface className="overflow-hidden border-line bg-surface shadow-[0_10px_30px_rgba(26,31,28,0.06)]">
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label="Utkal Microgreens farm and harvest highlights"
        className="relative"
        onMouseEnter={() => setHoverOrFocusPaused(true)}
        onMouseLeave={() => setHoverOrFocusPaused(false)}
        onFocusCapture={() => setHoverOrFocusPaused(true)}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setHoverOrFocusPaused(false);
          }
        }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="relative overflow-hidden aspect-[16/10] bg-stone">
          <div
            className="flex h-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ transform: `translateX(-${index * 100}%)` }}
          >
            {SLIDES.map((slide, i) => (
              <div
                key={slide.src}
                className="w-full h-full shrink-0 relative"
                aria-hidden={i !== index}
              >
                <img
                  src={slide.src}
                  alt={slide.alt}
                  width={1200}
                  height={750}
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="w-full h-full object-cover block"
                  loading={i === 0 ? 'eager' : 'lazy'}
                  fetchPriority={i === 0 ? 'high' : 'auto'}
                  decoding="async"
                />
              </div>
            ))}
          </div>

          <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-md bg-paper/95 border border-line text-[11px] font-semibold text-forest shadow-xs">
            {SLIDES[index].tag}
          </span>

          {/* Pause / Play Carousel Control (WCAG 2.2.2) */}
          <button
            type="button"
            onClick={() => setUserPaused((p) => !p)}
            aria-label={userPaused ? 'Play slide rotation' : 'Pause slide rotation'}
            aria-pressed={userPaused}
            className="absolute top-3.5 right-3.5 z-10 inline-flex items-center gap-1.5 px-2.5 h-8 rounded-full bg-paper/95 hover:bg-surface border border-line text-[11px] font-semibold text-ink transition-colors cursor-pointer shadow-xs"
          >
            {userPaused ? (
              <>
                <Play className="w-3 h-3 text-forest" aria-hidden="true" />
                <span>Play</span>
              </>
            ) : (
              <>
                <Pause className="w-3 h-3 text-forest" aria-hidden="true" />
                <span>Pause</span>
              </>
            )}
          </button>

          {/* Subtle navigation arrows */}
          <button
            type="button"
            onClick={prev}
            aria-label="Previous slide"
            className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-paper/90 hover:bg-surface border border-line text-ink items-center justify-center transition-colors cursor-pointer shadow-sm"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={next}
            aria-label="Next slide"
            className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-paper/90 hover:bg-surface border border-line text-ink items-center justify-center transition-colors cursor-pointer shadow-sm"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Daylight Caption & Slide Indicators */}
        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-line bg-surface">
          <div className="min-w-0">
            <p className="text-sm sm:text-base font-semibold text-ink">
              {SLIDES[index].caption}
            </p>
            <p className="text-xs sm:text-sm text-muted mt-0.5 leading-relaxed">
              {SLIDES[index].detail}
            </p>
          </div>

          <div
            className="flex items-center gap-1.5 shrink-0"
            role="group"
            aria-label="Choose a slide"
          >
            {SLIDES.map((s, i) => (
              <button
                key={s.src}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Slide ${i + 1} of ${SLIDES.length}: ${s.caption}`}
                aria-current={i === index ? 'true' : undefined}
                className={`h-2.5 rounded-full transition-all cursor-pointer ${
                  i === index
                    ? 'w-7 bg-forest'
                    : 'w-2.5 bg-line hover:bg-muted/60'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </WmSurface>
  );
}
