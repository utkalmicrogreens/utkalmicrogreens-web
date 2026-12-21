import { useState } from 'react';
import { PhotoView } from './PhotoView';
import { packExample } from '../data/packExample';

const stages = [
  {
    label: 'Growing',
    src: '/images/carousel-farm.webp',
    alt: 'Indoor growing racks with trays of microgreens',
    caption: 'Example of indoor growing racks with lights above each tray.',
  },
  packExample,
  {
    label: 'Serving',
    src: '/images/carousel-kitchen.webp',
    alt: 'A chef garnishing a plate with microgreens',
    caption: 'Serving suggestion. Add a few shoots just before the dish goes to the table.',
  },
];

export function FarmGallery() {
  const [selected, setSelected] = useState(0);
  const stage = stages[selected];
  return (
    <figure className="min-w-0">
      <PhotoView src={stage.src} alt={stage.alt} caption={stage.caption}
        className="w-full aspect-video rounded-xl bg-stone" />
      <div role="group" aria-label="Growing, packing and serving photos" className="mt-3 grid grid-cols-3 gap-2">
        {stages.map((item, index) => (
          <button key={item.label} type="button" aria-pressed={selected === index}
            onClick={() => setSelected(index)}
            className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line p-1.5 text-xs sm:text-sm font-semibold text-muted cursor-pointer hover:border-forest aria-pressed:border-forest aria-pressed:bg-forest-soft aria-pressed:text-forest">
            <img src={item.src} loading="lazy" alt="" className="hidden lg:block rounded size-8 object-cover" />
            {item.label}
          </button>
        ))}
      </div>
      <figcaption aria-live="polite" className="mt-3 min-h-10 text-sm leading-5 text-muted">
        {stage.caption}
      </figcaption>
    </figure>
  );
}
