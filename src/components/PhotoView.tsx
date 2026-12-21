import { useRef, useState } from 'react';
import { X } from './icons/FarmIcons';

interface PhotoViewProps {
  src: string;
  alt: string;
  caption?: string;
  className: string;
  compact?: boolean;
  eager?: boolean;
}

/** Show the uncropped source in a native modal with Escape and focus return. */
export function PhotoView({ src, alt, caption, className, compact, eager }: PhotoViewProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-label={`Enlarge photo: ${alt}`} aria-haspopup="dialog"
        className={`group relative block overflow-hidden cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${className}`}
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}>
        <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'}
          className="absolute inset-0 w-full h-full object-cover" />
        {!compact && (
          <span aria-hidden="true" className="absolute bottom-3 right-3 rounded-md bg-paper/95 px-3 py-2 text-xs font-semibold text-forest shadow-sm group-hover:bg-white">
            Enlarge
          </span>
        )}
      </button>
      <dialog ref={dialog} aria-label={alt} onClose={() => setOpen(false)}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
        className="m-auto max-w-[94vw] max-h-[94dvh] rounded-xl bg-paper text-ink backdrop:bg-black/75">
        <div className="flex items-center justify-between pl-4 pr-1 gap-4">
          <p className="text-sm font-semibold">{alt}</p>
          <button type="button" aria-label="Close photo" onClick={() => dialog.current?.close()}
            className="grid size-11 shrink-0 place-items-center cursor-pointer text-forest">
            <X className="size-5" />
          </button>
        </div>
        {open && <img src={src} alt={alt} className="w-auto max-w-full max-h-[69dvh] object-contain mx-auto" />}
        {caption && <p className="px-4 py-3 text-sm text-muted">{caption}</p>}
      </dialog>
    </>
  );
}
