/**
 * Phase 4 — single source of truth for the customer order lifecycle.
 *
 * Frontend scope only: Supabase RLS remains the authority for what a signed-in
 * role may write. These rules keep checkout copy, the customer tracker, and the
 * staff status controls aligned with one documented transition model.
 */

export const ORDER_STATUSES = [
  'Pending',
  'Harvesting',
  'Dispatched',
  'Delivered',
  'Cancelled',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type OrderActorRole =
  | 'owner'
  | 'manager'
  | 'editor'
  | 'fulfillment'
  | 'buyer';

export interface OrderStatusMeta {
  /** Staff-facing label used in the admin queue. */
  label: string;
  /** Short label for narrow screens. */
  shortLabel: string;
  /** Customer-facing heading. */
  customerLabel: string;
  /** Customer-facing explanation of the current state. */
  customerDetail: string;
  /** What staff should do next. */
  staffHint: string;
}

export const ORDER_STATUS_META: Record<OrderStatus, OrderStatusMeta> = {
  Pending: {
    label: 'Order Requested',
    shortLabel: 'Requested',
    customerLabel: 'Order request received',
    customerDetail:
      'We have your request. It can still be cancelled while the greens have not been cut.',
    staffHint:
      'Confirm stock and the delivery window, then move the order to Harvesting for the next 5:00 AM cut.',
  },
  Harvesting: {
    label: '5 AM Harvest Cut',
    shortLabel: 'Harvesting',
    customerLabel: 'Being harvested',
    customerDetail:
      'Your greens are being cut and packed in the 5:00 AM harvest slot.',
    staffHint:
      'Packed and chilled. Move to Dispatched once the cold-chain bag leaves the farm.',
  },
  Dispatched: {
    label: 'Cold-Chain Transit',
    shortLabel: 'Dispatched',
    customerLabel: 'On the way',
    customerDetail:
      'Your order is in chilled transit. Keep the phone reachable for the delivery call.',
    staffHint:
      'In transit. Mark Delivered only after the customer receives the order.',
  },
  Delivered: {
    label: 'Delivered Fresh',
    shortLabel: 'Delivered',
    customerLabel: 'Delivered',
    customerDetail:
      'Delivered. Refrigerate at 2°C–4°C and rinse just before serving.',
    staffHint: 'Closed. Delivered orders cannot be moved to another status.',
  },
  Cancelled: {
    label: 'Cancelled',
    shortLabel: 'Cancelled',
    customerLabel: 'Cancelled',
    customerDetail:
      'This order was cancelled before harvest. No greens were cut and nothing is payable.',
    staffHint: 'Closed. Cancelled orders cannot be reopened.',
  },
};

/** Statuses shown in the customer-facing four-stage tracker. */
export const CUSTOMER_TRACKING_STATUSES = [
  'Pending',
  'Harvesting',
  'Dispatched',
  'Delivered',
] as const;

export interface OrderStatusTransition {
  to: OrderStatus;
  /** Roles allowed to perform this transition in the staff UI. */
  roles: readonly OrderActorRole[];
}

/**
 * Forward-only lifecycle:
 *   Pending → Harvesting → Dispatched → Delivered
 * with cancellation allowed only before dispatch.
 */
export const ORDER_STATUS_TRANSITIONS: Record<
  OrderStatus,
  readonly OrderStatusTransition[]
> = {
  Pending: [
    { to: 'Harvesting', roles: ['owner', 'manager', 'fulfillment'] },
    { to: 'Cancelled', roles: ['owner', 'manager'] },
  ],
  Harvesting: [
    { to: 'Dispatched', roles: ['owner', 'manager', 'fulfillment'] },
    { to: 'Cancelled', roles: ['owner', 'manager'] },
  ],
  Dispatched: [
    { to: 'Delivered', roles: ['owner', 'manager', 'fulfillment'] },
  ],
  Delivered: [],
  Cancelled: [],
};

/** Buyers may self-cancel only while the order is still Pending. */
export const CUSTOMER_CANCELLABLE_STATUS: OrderStatus = 'Pending';

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

export function canTransitionOrderStatus(
  current: OrderStatus,
  next: OrderStatus,
  role: OrderActorRole
): boolean {
  if (current === next) return false;
  return ORDER_STATUS_TRANSITIONS[current].some(
    (rule) => rule.to === next && rule.roles.includes(role)
  );
}

export function getAllowedNextStatuses(
  current: OrderStatus,
  role: OrderActorRole
): OrderStatus[] {
  return ORDER_STATUS_TRANSITIONS[current]
    .filter((rule) => rule.roles.includes(role))
    .map((rule) => rule.to);
}

export function getOrderProgressIndex(status: OrderStatus): number {
  const idx = (CUSTOMER_TRACKING_STATUSES as readonly OrderStatus[]).indexOf(status);
  return idx >= 0 ? idx : 0;
}

export function canBuyerCancel(status: OrderStatus): boolean {
  return status === CUSTOMER_CANCELLABLE_STATUS;
}

export function getOrderPaymentLabel(status: OrderStatus): string {
  if (status === 'Cancelled') return 'Nothing payable';
  if (status === 'Delivered') return 'Collected on delivery';
  return 'Pay on delivery';
}

export function getCustomerNextStep(status: OrderStatus): {
  title: string;
  detail: string;
} {
  switch (status) {
    case 'Pending':
      return {
        title: 'We confirm your request',
        detail:
          'Our farm desk checks stock and your delivery window, then confirms on WhatsApp.',
      };
    case 'Harvesting':
      return {
        title: 'Cut fresh at 5:00 AM',
        detail:
          'Your greens are harvested to order and packed dry at 2°C–4°C in the next slot.',
      };
    case 'Dispatched':
      return {
        title: 'Chilled transit',
        detail:
          'The cold-chain bag is on its way. Keep your phone reachable for the delivery call.',
      };
    case 'Delivered':
      return {
        title: 'Store at 2°C–4°C',
        detail:
          'Refrigerate immediately and rinse lightly just before eating or plating.',
      };
    case 'Cancelled':
      return {
        title: 'Nothing was cut or charged',
        detail:
          'This order was cancelled before harvest. You can reorder the same items anytime.',
      };
  }
}

/**
 * Checkout decision for Phase 4: Utkal does not collect online payment on this
 * website. Checkout creates an order request; the farm desk confirms it and the
 * customer pays by UPI or cash on delivery.
 *
 * Keeping the copy here means a future online-payment launch only needs this
 * block (and the payment gateway/backend) updated — not every screen.
 */
export const CHECKOUT_PAYMENT_MODEL = {
  id: 'pay-on-delivery',
  label: 'Pay on delivery',
  summary: 'No online payment is collected on this website.',
  detail:
    'Place your order request now. Our farm desk confirms it on WhatsApp, then you pay by UPI or cash when your chilled greens arrive.',
  shortNote: 'No online payment now · Pay by UPI or cash at delivery.',
  ctaSolo: 'Place Order · Pay on Delivery',
  ctaBulk: 'Send Bulk Order · Pay on Delivery',
  confirmationTitleSolo: 'Order request received',
  confirmationTitleBulk: 'Bulk order request received',
  confirmationDetail:
    'No online payment was taken. Our farm desk will confirm your delivery window on WhatsApp. Pay by UPI or cash when your order arrives.',
  steps: [
    'Order request received',
    'Harvested & packed fresh',
    'Pay on delivery',
  ],
} as const;
