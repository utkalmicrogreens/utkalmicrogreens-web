import { MicrogreenProduct, PackSize } from '../data/products';

export type PurchaseCadence = 'one-time' | 'weekly' | 'twice-weekly';
export type OfferTag = 'standard' | 'sample-kit' | 'wholesale';

export interface CartItem {
  productId: string;
  packSize: PackSize;
  quantity: number;
  cadence?: PurchaseCadence;
  offerTag?: OfferTag;
}

export const FREE_DELIVERY_THRESHOLD_INR = 999;
export const STANDARD_DELIVERY_FEE_INR = 69;

export const SAMPLE_KIT_IDS = ['broccoli', 'sunflower', 'radish', 'pea-shoots'] as const;
export const SAMPLE_KIT_PRICE_INR = 499;
export const WEEKLY_SUBSCRIPTION_DISCOUNT_PCT = 10;

export const WHOLESALE_TIERS = [
  {
    id: 'trial',
    name: 'Trial',
    volume: '< 3 kg / week',
    minKg: 0,
    targetMultiplier: 1,
    discountLabel: 'Standard rate',
    discountPct: 0,
    popular: false,
    perks: [
      '500 g vented kitchen packs',
      'Zero minimum commitment',
      'Ideal for menu trials & pop-ups',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    volume: '3 – 5.5 kg / week',
    minKg: 3,
    targetMultiplier: 1,
    discountLabel: '10% Off',
    discountPct: 10,
    popular: false,
    perks: [
      'Free chilled delivery included',
      'Fixed weekly harvest slot',
      '0% GST commercial invoice',
    ],
  },
  {
    id: 'commercial',
    name: 'Commercial',
    volume: '6 – 9.5 kg / week',
    minKg: 6,
    targetMultiplier: 2,
    discountLabel: '16% Off',
    discountPct: 16,
    popular: true,
    perks: [
      'Priority 5:00 AM dry-cut slot',
      'Weekly or twice-weekly drops',
      '6-hour freshness claim window',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    volume: '10+ kg / week',
    minKg: 10,
    targetMultiplier: 4,
    discountLabel: '22% Off',
    discountPct: 22,
    popular: false,
    perks: [
      'Dedicated farm account desk',
      'Custom reserved grow trays',
      'Multi-outlet billing support',
    ],
  },
] as const;

export type WholesaleTier = (typeof WHOLESALE_TIERS)[number];

export function packSizeToKg(packSize: PackSize): number {
  if (packSize === '1kg') return 1;
  if (packSize === '500g') return 0.5;
  return 0.1;
}

export function getActiveWholesaleTier(totalKg: number): WholesaleTier {
  if (totalKg >= 10) return WHOLESALE_TIERS[3];
  if (totalKg >= 6) return WHOLESALE_TIERS[2];
  if (totalKg >= 3) return WHOLESALE_TIERS[1];
  return WHOLESALE_TIERS[0];
}

export function getNextWholesaleTier(totalKg: number): WholesaleTier | null {
  if (totalKg < 3) return WHOLESALE_TIERS[1];
  if (totalKg < 6) return WHOLESALE_TIERS[2];
  if (totalKg < 10) return WHOLESALE_TIERS[3];
  return null;
}

export function normalizeCadence(cadence?: PurchaseCadence): PurchaseCadence {
  if (cadence === 'weekly' || cadence === 'twice-weekly') return cadence;
  return 'one-time';
}

export function normalizeOfferTag(offerTag?: OfferTag): OfferTag {
  if (offerTag === 'sample-kit' || offerTag === 'wholesale') return offerTag;
  return 'standard';
}

export function getCadenceLabel(cadence?: PurchaseCadence): string {
  if (cadence === 'weekly') return 'Weekly auto-harvest';
  if (cadence === 'twice-weekly') return 'Twice-weekly supply';
  return 'One-time order';
}

export function getCartItemKey(
  productId: string,
  packSize: PackSize,
  cadence?: PurchaseCadence,
  offerTag?: OfferTag
): string {
  return `${productId}::${packSize}::${normalizeCadence(cadence)}::${normalizeOfferTag(offerTag)}`;
}

export interface PricedCartLine {
  key: string;
  item: CartItem;
  product: MicrogreenProduct;
  cadence: PurchaseCadence;
  offerTag: OfferTag;
  listUnitPriceINR: number;
  effectiveUnitPriceINR: number;
  lineListTotalINR: number;
  lineFinalTotalINR: number;
  discountPct: number;
  offerBadge: string | null;
}

export interface CartPricingSummary {
  lines: PricedCartLine[];
  listSubtotalINR: number;
  subtotalINR: number;
  offerSavingsINR: number;
  sampleKitSets: number;
  sampleKitDiscountINR: number;
  volumeTier: WholesaleTier;
  standardWeightKg: number;
  hasRecurringItems: boolean;
  deliveryFeeEstimateINR: number;
  estimatedTotalWithDeliveryINR: number;
}

export interface OrderTotalsInput {
  /** Sum of list prices before any offer or promo discount. */
  listSubtotalINR: number;
  /** Automatic offer savings already reflected in the cart subtotal. */
  offerSavingsINR: number;
  /** Promo-code discount applied on the post-offer cart subtotal. */
  couponDiscountINR: number;
  deliveryFeeINR: number;
}

export interface OrderTotals {
  subtotalINR: number;
  discountINR: number;
  shippingINR: number;
  totalINR: number;
}

/**
 * Phase 4 pricing definition used by checkout and the persisted order columns:
 *
 *   subtotal_inr = list prices before discounts
 *   discount_inr = automatic offer savings + promo discount
 *   shipping_inr = chilled delivery fee actually charged
 *   total_inr    = subtotal_inr - discount_inr + shipping_inr
 *
 * Keeping this in one helper prevents the displayed total and the Supabase
 * columns from drifting apart.
 */
export function buildOrderTotals({
  listSubtotalINR,
  offerSavingsINR,
  couponDiscountINR,
  deliveryFeeINR,
}: OrderTotalsInput): OrderTotals {
  const subtotalINR = Math.max(0, Math.round(listSubtotalINR));
  const discountINR = Math.min(
    subtotalINR,
    Math.max(0, Math.round(offerSavingsINR + couponDiscountINR))
  );
  const shippingINR = Math.max(0, Math.round(deliveryFeeINR));

  return {
    subtotalINR,
    discountINR,
    shippingINR,
    totalINR: subtotalINR - discountINR + shippingINR,
  };
}

/**
 * Single source of truth for all storefront offer pricing:
 * 1. Commercial Tasting Kit (4 × 100 g = ₹499 exact)
 * 2. Wholesale Volume Slabs (3 kg -10%, 6 kg -16%, 10+ kg -22%)
 * 3. Weekly / Twice-Weekly Auto-Harvest Subscription (-10%)
 */
export function calculateCartPricing(
  items: CartItem[],
  products: MicrogreenProduct[]
): CartPricingSummary {
  const productMap = new Map(products.map((p) => [p.id, p]));

  // 1. Check how many complete 4-Pack Commercial Tasting Kits are present
  const kitQuantities = SAMPLE_KIT_IDS.map((id) => {
    const match = items.find(
      (i) =>
        i.productId === id &&
        i.packSize === '100g' &&
        normalizeOfferTag(i.offerTag) === 'sample-kit'
    );
    return match ? match.quantity : 0;
  });
  const sampleKitSets = kitQuantities.every((q) => q > 0)
    ? Math.min(...kitQuantities)
    : 0;

  const singleKitListPrice = SAMPLE_KIT_IDS.reduce((sum, id) => {
    const p = productMap.get(id);
    return sum + (p ? p.prices['100g'] : 0);
  }, 0);

  const sampleKitDiscountINR =
    sampleKitSets > 0
      ? Math.max(0, singleKitListPrice - SAMPLE_KIT_PRICE_INR) * sampleKitSets
      : 0;

  // 2. Calculate total weight of non-kit items for wholesale volume slab
  const standardWeightGrams = items.reduce((sum, item) => {
    if (normalizeOfferTag(item.offerTag) === 'sample-kit') return sum;
    return sum + Math.round(packSizeToKg(item.packSize) * 1000) * item.quantity;
  }, 0);

  const standardWeightKg = standardWeightGrams / 1000;
  const volumeTier = getActiveWholesaleTier(standardWeightKg);

  // 3. Price every line consistently
  let listSubtotalINR = 0;
  let linesFinalWithoutKitDiscount = 0;
  let hasRecurringItems = false;

  const lines: PricedCartLine[] = [];

  for (const item of items) {
    const product = productMap.get(item.productId);
    if (!product) continue;

    const cadence = normalizeCadence(item.cadence);
    const offerTag = normalizeOfferTag(item.offerTag);
    const listUnitPriceINR = product.prices[item.packSize];
    const lineListTotalINR = listUnitPriceINR * item.quantity;
    listSubtotalINR += lineListTotalINR;

    if (cadence !== 'one-time') {
      hasRecurringItems = true;
    }

    if (offerTag === 'sample-kit' && sampleKitSets > 0) {
      linesFinalWithoutKitDiscount += lineListTotalINR;
      lines.push({
        key: getCartItemKey(item.productId, item.packSize, cadence, offerTag),
        item,
        product,
        cadence,
        offerTag,
        listUnitPriceINR,
        effectiveUnitPriceINR: listUnitPriceINR,
        lineListTotalINR,
        lineFinalTotalINR: lineListTotalINR,
        discountPct: 0,
        offerBadge: '₹499 Tasting Kit',
      });
      continue;
    }

    const isRecurring = cadence === 'weekly' || cadence === 'twice-weekly';
    const discountPct = Math.max(
      volumeTier.discountPct,
      isRecurring ? WEEKLY_SUBSCRIPTION_DISCOUNT_PCT : 0
    );
    const effectiveUnitPriceINR =
      discountPct > 0
        ? Math.round(listUnitPriceINR * (100 - discountPct) / 100)
        : listUnitPriceINR;
    const lineFinalTotalINR = effectiveUnitPriceINR * item.quantity;
    linesFinalWithoutKitDiscount += lineFinalTotalINR;

    let offerBadge: string | null = null;
    if (volumeTier.discountPct > 0 && volumeTier.discountPct >= (isRecurring ? WEEKLY_SUBSCRIPTION_DISCOUNT_PCT : 0)) {
      offerBadge = isRecurring
        ? `${getCadenceLabel(cadence)} · ${volumeTier.name} -${volumeTier.discountPct}%`
        : `${volumeTier.name} Bulk -${volumeTier.discountPct}%`;
    } else if (isRecurring) {
      offerBadge = `${getCadenceLabel(cadence)} (-${WEEKLY_SUBSCRIPTION_DISCOUNT_PCT}%)`;
    }

    lines.push({
      key: getCartItemKey(item.productId, item.packSize, cadence, offerTag),
      item,
      product,
      cadence,
      offerTag,
      listUnitPriceINR,
      effectiveUnitPriceINR,
      lineListTotalINR,
      lineFinalTotalINR,
      discountPct,
      offerBadge,
    });
  }

  const subtotalINR = Math.max(0, linesFinalWithoutKitDiscount - sampleKitDiscountINR);
  const offerSavingsINR = Math.max(0, listSubtotalINR - subtotalINR);
  const deliveryFeeEstimateINR =
    subtotalINR === 0 || subtotalINR >= FREE_DELIVERY_THRESHOLD_INR
      ? 0
      : STANDARD_DELIVERY_FEE_INR;
  const estimatedTotalWithDeliveryINR = subtotalINR + deliveryFeeEstimateINR;

  return {
    lines,
    listSubtotalINR,
    subtotalINR,
    offerSavingsINR,
    sampleKitSets,
    sampleKitDiscountINR,
    volumeTier,
    standardWeightKg,
    hasRecurringItems,
    deliveryFeeEstimateINR,
    estimatedTotalWithDeliveryINR,
  };
}
