import { useState } from 'react';
import { useLocationPin } from '../context/LocationContext';
import { BRAND_PROMISES } from '../data/policies';
import { FREE_DELIVERY_THRESHOLD_INR, STANDARD_DELIVERY_FEE_INR } from '../lib/pricing';
import { MapPin } from './icons/FarmIcons';

export function DeliveryCheck() {
  const { pinCode, deliveryInfo, updatePinCode } = useLocationPin();
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState('');
  const result = draft === null ? deliveryInfo : null;

  return (
    <div id="delivery-check" className="scroll-mt-48">
      <h2 className="text-xl font-semibold text-ink">Chilled delivery</h2>
      <p className="mt-2 text-sm text-muted">
        ₹{STANDARD_DELIVERY_FEE_INR} delivery · Free from ₹{FREE_DELIVERY_THRESHOLD_INR} after discounts
      </p>
      <form className="mt-4 flex gap-2" onSubmit={(event) => {
        event.preventDefault();
        const checked = updatePinCode(draft ?? pinCode);
        setError(checked.ok ? '' : checked.message);
        if (checked.ok) setDraft(null);
      }}>
        <label className="relative flex-1 min-w-0">
          <MapPin className="absolute left-3 top-3.5 size-4 text-forest" />
          <span className="sr-only">Delivery PIN code</span>
          <input type="text" inputMode="numeric" maxLength={6} placeholder="6-digit PIN"
            className="w-full min-h-11 rounded-lg bg-paper border border-line pl-9 pr-2 text-sm focus-visible:outline-forest"
            value={draft ?? pinCode} aria-invalid={!!error} aria-describedby="delivery-result"
            onChange={(event) => {
              setDraft(event.target.value.replace(/\D/g, ''));
              setError('');
            }} />
        </label>
        <button type="submit" className="bg-forest rounded-lg px-4 text-sm text-white font-semibold hover:bg-forest-dark cursor-pointer">
          Check PIN
        </button>
      </form>
      <div id="delivery-result" role="status" className="mt-3 text-sm leading-relaxed">
        {error ? <p className="text-terracotta">{error}</p> : result ? (
          <div className="rounded-lg bg-forest-soft p-3 text-forest">
            <p>{result.message}</p>
            <a className="inline-block mt-2 font-semibold underline underline-offset-4"
              href={`https://wa.me/${BRAND_PROMISES.whatsappDigits}?text=${encodeURIComponent(
                `Can you deliver chilled microgreens to PIN ${result.pinCode}? When would they arrive?`
              )}`} target="_blank" rel="noopener noreferrer">
              Ask the farm on WhatsApp
            </a>
          </div>
        ) : <p className="text-muted">Check your area for an estimate. Harvest and packing time are separate.</p>}
      </div>
    </div>
  );
}
