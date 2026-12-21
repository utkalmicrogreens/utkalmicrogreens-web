// Prefixes describe regional transit estimates only. They cannot verify a
// specific courier lane, the next harvest, or an available delivery slot.
const odisha = new Set(['75', '76', '77']);
const express = new Set(['11', '12', '20', '30', '38', '40', '41', '50', '56', '60', '68', '70']);

export function evaluateIndianPin(rawPin: string) {
  const pinCode = rawPin.trim();
  // Match place_cod_order. "ok" means valid input format only.
  if (!/^[1-8]\d{5}$/.test(pinCode)) {
    return { ok: false, pinCode, etaShort: '', message: 'Enter a six-digit PIN starting with 1–8.' };
  }

  const prefix = pinCode.slice(0, 2);
  const transit = odisha.has(prefix) ? 'about 24 hours' : express.has(prefix) ? '24–36 hours' : null;
  return {
    ok: true,
    pinCode,
    etaShort: transit ? `Est. ${transit} after dispatch` : 'Check coverage with the farm',
    message: transit
      ? `Regional estimate for ${pinCode} is ${transit} after dispatch. Confirm coverage and the next dispatch with the farm.`
      : `We don’t have a delivery estimate for ${pinCode}. Confirm coverage and timing with the farm before ordering.`,
  };
}

export type PinEvaluation = ReturnType<typeof evaluateIndianPin>;
