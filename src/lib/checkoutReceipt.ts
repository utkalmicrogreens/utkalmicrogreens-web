import type { B2BOrder, OrderLineItem } from '../context/OrdersContext';
import { formatINR } from '../data/products';

export interface SavedReceipt {
  order_number: string;
  account_kind: string;
  business_name: string;
  customer_name: string;
  customer_phone: string;
  shipping_address: string;
  delivery_city: string;
  delivery_schedule: string;
  state_name: string;
  pin_code: string;
  items: OrderLineItem[];
  subtotal_inr: number;
  discount_inr: number;
  shipping_inr: number;
  total_inr: number;
}

export function orderConfirmation(row: SavedReceipt) {
  const orderType: B2BOrder['orderType'] = row.account_kind === 'business' ? 'bulk' : 'solo';
  const recipientLabel = row.business_name || row.customer_name;
  return {
    orderId: row.order_number, orderType, recipientLabel,
    city: row.delivery_city, state: row.state_name, pinCode: row.pin_code,
    subtotalINR: row.subtotal_inr, discountINR: row.discount_inr,
    shippingINR: row.shipping_inr, totalINR: row.total_inr,
    summaryText: [
      row.order_number, recipientLabel, row.customer_phone,
      [row.shipping_address, row.state_name, row.pin_code].join(', '),
      row.delivery_schedule,
      ...row.items.map(line => `${line.productName} (${line.packSize}) × ${line.quantity} at ${formatINR(line.unitPriceINR)} each`),
      `List subtotal ${formatINR(row.subtotal_inr)}`,
      `Savings ${formatINR(row.discount_inr)}`,
      `Delivery ${formatINR(row.shipping_inr)}`,
      `Due on delivery ${formatINR(row.total_inr)}`,
    ].join('\n'),
  };
}
