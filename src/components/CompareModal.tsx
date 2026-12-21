import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, Scale, ShoppingBag, X } from './icons/FarmIcons';
import { formatINR, MicrogreenProduct } from '../data/products';
import { useCatalog } from '../context/CatalogContext';
import { useCart } from '../context/CartContext';
import { useShopPreferences } from '../context/ShopPreferencesContext';

interface CompareTrayProps {
  onOpenModal: () => void;
}

export function CompareTray({ onOpenModal }: CompareTrayProps) {
  const { products } = useCatalog();
  const { compareIds, removeCompare, clearCompare } = useShopPreferences();

  if (compareIds.length === 0) return null;

  const selected = compareIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is MicrogreenProduct => Boolean(p));

  if (selected.length === 0) return null;

  // Always sit cleanly above the 5-tab mobile bottom nav bar on small screens
  const bottomClass = 'bottom-20 md:bottom-5';

  return (
    <div
      className={`fixed ${bottomClass} inset-x-4 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 z-40 max-w-2xl md:w-full`}
    >
      <div className="bg-surface border border-line rounded-2xl shadow-[0_14px_38px_rgba(26,31,28,0.18)] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 overflow-x-auto">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest shrink-0">
            <Scale className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Compare ({selected.length}/3)</span>
          </span>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {selected.map((p) => (
              <div
                key={p.id}
                className="inline-flex items-center gap-1.5 bg-paper border border-line rounded-lg pl-1 pr-1.5 py-1 shrink-0"
              >
                <img
                  src={p.image}
                  alt={p.name}
                  className="w-6 h-6 sm:w-7 sm:h-7 rounded object-cover shrink-0"
                />
                <span className="text-xs font-semibold text-ink max-w-[60px] sm:max-w-[95px] truncate">
                  {p.name}
                </span>
                <button
                  type="button"
                  onClick={() => removeCompare(p.id)}
                  aria-label={`Remove ${p.name} from compare`}
                  className="text-muted hover:text-terracotta cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2.5 ml-auto shrink-0">
          <button
            type="button"
            onClick={clearCompare}
            className="text-xs font-semibold text-muted hover:text-ink cursor-pointer"
          >
            Clear
          </button>
          <button
            type="button"
            disabled={selected.length < 2}
            onClick={onOpenModal}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              selected.length >= 2
                ? 'bg-terracotta hover:bg-terracotta-hover text-white cursor-pointer'
                : 'bg-stone text-muted cursor-not-allowed'
            }`}
          >
            {selected.length >= 2
              ? `Compare Now (${selected.length})`
              : 'Pick 1 more'}
          </button>
        </div>
      </div>
    </div>
  );
}

interface CompareModalProps {
  open: boolean;
  onClose: () => void;
}

export function CompareModal({ open, onClose }: CompareModalProps) {
  const { products } = useCatalog();
  const { addItem, updateQuantity, getItemQuantity } = useCart();
  const { compareIds, removeCompare } = useShopPreferences();

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const selected = compareIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is MicrogreenProduct => Boolean(p));

  if (selected.length < 2) return null;

  const min100 = Math.min(...selected.map((p) => p.prices['100g']));
  const min500 = Math.min(...selected.map((p) => p.prices['500g']));
  const min1k = Math.min(...selected.map((p) => p.prices['1kg']));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Compare micro-greens side by side"
    >
      <div
        onClick={onClose}
        className="absolute inset-0 bg-ink/45 backdrop-blur-[1px]"
      />

      <div className="relative z-10 w-full max-w-5xl max-h-[90vh] bg-paper border border-line rounded-2xl shadow-2xl flex flex-col overflow-hidden ug-fade-up">
        <div className="px-5 py-4 bg-surface border-b border-line flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-forest" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-ink">
              Compare Varieties ({selected.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comparison"
            className="w-10 h-10 rounded-lg border border-line bg-paper inline-flex items-center justify-center text-ink hover:border-forest cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-x-auto overflow-y-auto p-5">
          <table className="w-full min-w-[600px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line">
                <th className="w-36 text-left py-3 pr-4 text-xs font-semibold uppercase tracking-wider text-muted align-top">
                  Specification
                </th>
                {selected.map((p) => (
                  <th key={p.id} className="text-left py-3 px-3 align-top">
                    <div className="relative">
                      <img
                        src={p.image}
                        alt={p.name}
                        className="w-full h-32 object-cover rounded-xl border border-line mb-2.5"
                      />
                      <button
                        type="button"
                        onClick={() => removeCompare(p.id)}
                        aria-label={`Remove ${p.name}`}
                        className="absolute top-2 right-2 w-10 h-10 rounded-full bg-paper/90 border border-line inline-flex items-center justify-center text-muted hover:text-terracotta cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <Link
                      to={`/product/${p.slug}`}
                      onClick={onClose}
                      className="text-base font-semibold text-ink hover:text-forest"
                    >
                      {p.name}
                    </Link>
                    <p className="text-xs font-normal text-muted italic">
                      {p.botanicalName}
                    </p>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-line">
              <tr>
                <td className="py-3 pr-4 text-xs font-semibold text-muted">100 g Trial</td>
                {selected.map((p) => (
                  <td
                    key={p.id}
                    className={`py-3 px-3 tabular-nums font-semibold ${
                      p.prices['100g'] === min100 ? 'text-forest' : 'text-ink'
                    }`}
                  >
                    {formatINR(p.prices['100g'])}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 text-xs font-semibold text-muted">500 g Kitchen</td>
                {selected.map((p) => (
                  <td
                    key={p.id}
                    className={`py-3 px-3 tabular-nums font-semibold ${
                      p.prices['500g'] === min500 ? 'text-forest' : 'text-ink'
                    }`}
                  >
                    {formatINR(p.prices['500g'])}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 text-xs font-semibold text-muted">1 kg Bulk</td>
                {selected.map((p) => (
                  <td
                    key={p.id}
                    className={`py-3 px-3 tabular-nums font-semibold ${
                      p.prices['1kg'] === min1k ? 'text-forest' : 'text-ink'
                    }`}
                  >
                    {formatINR(p.prices['1kg'])}{' '}
                    <span className="text-xs font-normal text-muted">
                      ({formatINR(Math.round(p.prices['1kg'] / 10))}/100 g)
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 text-xs font-semibold text-muted">Flavour</td>
                {selected.map((p) => (
                  <td key={p.id} className="py-3 px-3">
                    <span className="font-semibold text-ink block">{p.flavour}</span>
                    <span className="text-xs text-muted">{p.flavourNote}</span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 text-xs font-semibold text-muted">Harvest Cycle</td>
                {selected.map((p) => (
                  <td key={p.id} className="py-3 px-3 text-ink tabular-nums">
                    {p.harvestDays}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 text-xs font-semibold text-muted">Shelf Life</td>
                {selected.map((p) => (
                  <td key={p.id} className="py-3 px-3 text-ink">
                    {p.shelfLifeDays} ({p.storageTemp})
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 text-xs font-semibold text-muted">Best For</td>
                {selected.map((p) => (
                  <td key={p.id} className="py-3 px-3 text-xs text-muted">
                    {p.buyerFocus.join(', ')}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 text-xs font-semibold text-muted">Key Nutrients</td>
                {selected.map((p) => (
                  <td key={p.id} className="py-3 px-3">
                    <div className="flex flex-wrap gap-1">
                      {p.keyNutrients.map((n) => (
                        <span
                          key={n}
                          className="text-[11px] font-medium px-2 py-0.5 rounded bg-forest-soft text-forest"
                        >
                          {n}
                        </span>
                      ))}
                    </div>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-4 pr-4 text-xs font-semibold text-muted">Quick Add (500 g)</td>
                {selected.map((p) => {
                  const qty = getItemQuantity(p.id, '500g');
                  return (
                    <td key={p.id} className="py-4 px-3">
                      {qty > 0 ? (
                        <div className="inline-flex items-center bg-forest text-white rounded-lg overflow-hidden">
                          <button
                            type="button"
                            onClick={() => updateQuantity(p.id, '500g', qty - 1)}
                            aria-label={`Decrease ${p.name}`}
                            className="w-10 h-10 inline-flex items-center justify-center hover:bg-forest-dark cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center text-xs font-semibold tabular-nums">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(p.id, '500g', qty + 1)}
                            aria-label={`Increase ${p.name}`}
                            className="w-10 h-10 inline-flex items-center justify-center hover:bg-forest-dark cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addItem(p.id, '500g', 1)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-terracotta hover:bg-terracotta-hover text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Add · {formatINR(p.prices['500g'])}</span>
                        </button>
                      )}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
