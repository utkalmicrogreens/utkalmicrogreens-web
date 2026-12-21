import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

import { evaluateIndianPin, type PinEvaluation } from '../lib/delivery';

const PIN_STORAGE_KEY = 'utkal-greens-pin-v1';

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
      return saved && evaluateIndianPin(saved).ok ? saved : '';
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
