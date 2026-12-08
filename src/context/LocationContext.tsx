import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

const PIN_STORAGE_KEY = 'utkal-greens-pin-v1';

export interface PinEvaluation {
  ok: boolean;
  pinCode: string;
  regionLabel: string;
  etaShort: string;
  message: string;
}

export function evaluateIndianPin(rawPin: string): PinEvaluation {
  const clean = rawPin.trim();
  if (!/^[1-8]\d{5}$/.test(clean)) {
    return {
      ok: false,
      pinCode: clean,
      regionLabel: '',
      etaShort: '',
      message: 'Enter a valid 6-digit Indian PIN code (e.g. 751024).',
    };
  }
  const prefix2 = clean.slice(0, 2);
  if (prefix2 === '75' || prefix2 === '76' || prefix2 === '77') {
    return {
      ok: true,
      pinCode: clean,
      regionLabel: 'Odisha (Est.)',
      etaShort: 'Est. Tomorrow 7 AM',
      message: `Estimated next-day morning chilled delivery to ${clean} (within 24 hrs from Bhubaneswar; final slot confirmed at checkout).`,
    };
  }
  const expressPrefixes = new Set([
    '11', '12', '20', '30', '38', '40', '41', '50', '56', '60', '68', '70',
  ]);
  if (expressPrefixes.has(prefix2)) {
    return {
      ok: true,
      pinCode: clean,
      regionLabel: 'Metro Express (Est.)',
      etaShort: 'Est. 24–36 hrs',
      message: `Estimated 24–36 hr express cold-chain delivery to ${clean} (subject to courier lane & 5:00 AM cut-off; confirm on WhatsApp for urgent slots).`,
    };
  }
  return {
    ok: true,
    pinCode: clean,
    regionLabel: 'Pan-India (Est.)',
    etaShort: 'Est. 36–48 hrs',
    message: `Estimated 36–48 hr chilled dispatch to ${clean} (courier coverage confirmed at checkout or via our Bhubaneswar desk).`,
  };
}

interface LocationContextValue {
  pinCode: string;
  deliveryInfo: PinEvaluation | null;
  updatePinCode: (pin: string) => PinEvaluation;
  clearPinCode: () => void;
}

const LocationContext = createContext<LocationContextValue | null>(null);

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [pinCode, setPinCode] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(PIN_STORAGE_KEY);
      return saved && /^[1-8]\d{5}$/.test(saved) ? saved : '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    try {
      if (pinCode) {
        localStorage.setItem(PIN_STORAGE_KEY, pinCode);
      } else {
        localStorage.removeItem(PIN_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [pinCode]);

  const deliveryInfo = useMemo(
    () => (pinCode ? evaluateIndianPin(pinCode) : null),
    [pinCode]
  );

  const updatePinCode = (raw: string): PinEvaluation => {
    const result = evaluateIndianPin(raw);
    if (result.ok) {
      setPinCode(result.pinCode);
    }
    return result;
  };

  const clearPinCode = () => setPinCode('');

  return (
    <LocationContext.Provider
      value={{ pinCode, deliveryInfo, updatePinCode, clearPinCode }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export function useLocationPin() {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error('useLocationPin must be used within a LocationProvider');
  }
  return ctx;
}
