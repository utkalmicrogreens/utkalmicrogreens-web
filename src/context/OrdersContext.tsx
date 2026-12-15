import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { PackSize } from '../data/products';
import { supabase } from '../lib/supabase';
import {
  canTransitionOrderStatus,
  isOrderStatus,
  type OrderStatus,
} from '../lib/orderLifecycle';
import { isStaffRole, useAuth } from './AuthContext';

export type { OrderStatus } from '../lib/orderLifecycle';
export type OrderType = 'solo' | 'bulk';

export interface OrderLineItem {
  productId: string;
  productName: string;
  packSize: PackSize;
  quantity: number;
  unitPriceINR: number;
  cadence?: 'one-time' | 'weekly' | 'twice-weekly';
  offerBadge?: string;
}

export interface B2BOrder {
  orderId: string;
  createdAt: string;
  orderType?: OrderType;
  businessName: string;
  businessType: string;
  contactName: string;
  phone?: string;
  gstin?: string;
  city: string;
  state: string;
  pinCode: string;
  schedule: string;
  status: OrderStatus;
  totalINR: number;
  items: OrderLineItem[];
}

export interface RecordOrderInput extends Omit<B2BOrder, 'status' | 'createdAt'> {
  addressLine?: string;
  subtotalINR?: number;
  discountINR?: number;
  shippingINR?: number;
}

interface DbOrderRow {
  order_number: string;
  created_at: string;
  account_kind: 'personal' | 'business';
  customer_name: string;
  customer_phone: string;
  business_name: string | null;
  gstin: string | null;
  shipping_address: string;
  pin_code: string;
  state_name: string;
  items: OrderLineItem[];
  total_inr: number;
  status: string;
}

function mapDbStatus(status: string): OrderStatus {
  if (isOrderStatus(status)) return status;
  return 'Pending';
}

function toDbStatus(status: OrderStatus): string {
  return status === 'Pending' ? 'Received' : status;
}

function mapDbOrder(row: DbOrderRow): B2BOrder {
  const isBulk = row.account_kind === 'business';
  return {
    orderId: row.order_number,
    createdAt: row.created_at,
    orderType: isBulk ? 'bulk' : 'solo',
    businessName: isBulk
      ? row.business_name || row.customer_name
      : row.customer_name,
    businessType: isBulk ? 'Commercial / B2B' : 'Personal / Home',
    contactName: row.customer_name,
    phone: row.customer_phone || undefined,
    gstin: row.gstin || undefined,
    city: row.shipping_address,
    state: row.state_name || 'Odisha',
    pinCode: row.pin_code,
    schedule: isBulk ? 'Recurring / Bulk' : 'One-time order',
    status: mapDbStatus(row.status),
    totalINR: row.total_inr,
    items: Array.isArray(row.items) ? row.items : [],
  };
}

function playNewOrderChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now); // D5
    osc.frequency.setValueAtTime(880, now + 0.12); // A5
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  } catch {
    // Ignore autoplay restriction if user hasn't interacted yet
  }
}

interface OrdersContextValue {
  /** All store orders for Staff/Admin (/admin); mirrors myOrders for normal buyers */
  orders: B2BOrder[];
  /** Strictly current user's own orders (user_id = auth.uid()) for /orders */
  myOrders: B2BOrder[];
  /** Most recent live incoming order for Owner/Staff screen alert */
  latestLiveOrder: B2BOrder | null;
  dismissLiveOrderAlert: () => void;
  ordersLoading: boolean;
  refreshOrders: () => Promise<void>;
  recordOrder: (order: RecordOrderInput) => Promise<{
    ok: boolean;
    error?: string;
    /** True when the same order number already existed and was safely reused. */
    duplicate?: boolean;
  }>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<{ ok: boolean; error?: string }>;
  cancelOrder: (orderId: string) => Promise<{ ok: boolean; error?: string }>;
  seedTestOrders: () => void;
  clearOrders: () => void;
}

const LEGACY_ORDERS_KEY = 'utkal-greens-orders-v1';

const OrdersContext = createContext<OrdersContextValue | null>(null);

export function OrdersProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [orders, setOrders] = useState<B2BOrder[]>([]);
  const [myOrders, setMyOrders] = useState<B2BOrder[]>([]);
  const [latestLiveOrder, setLatestLiveOrder] = useState<B2BOrder | null>(null);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const dismissLiveOrderAlert = useCallback(() => setLatestLiveOrder(null), []);

  // Immediately purge legacy shared localStorage orders to prevent cross-user leakage
  useEffect(() => {
    try {
      localStorage.removeItem(LEGACY_ORDERS_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const refreshOrders = useCallback(async () => {
    if (!supabase || !user?.id) {
      setMyOrders([]);
      setOrders([]);
      return;
    }

    setOrdersLoading(true);
    try {
      // 1. Always fetch strictly this user's own orders for /orders ("My Orders")
      const { data: ownData, error: ownErr } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      const mappedOwn =
        !ownErr && Array.isArray(ownData)
          ? (ownData as DbOrderRow[]).map(mapDbOrder)
          : [];
      setMyOrders(mappedOwn);

      // 2. Fetch full store orders ONLY when signed in as verified staff for /admin
      if (isStaffRole(user.role)) {
        const { data: allData, error: allErr } = await supabase
          .from('orders')
          .select('*')
          .order('created_at', { ascending: false });

        if (!allErr && Array.isArray(allData)) {
          setOrders((allData as DbOrderRow[]).map(mapDbOrder));
        } else {
          setOrders(mappedOwn);
        }
      } else {
        setOrders(mappedOwn);
      }
    } finally {
      setOrdersLoading(false);
    }
  }, [user?.id, user?.role]);

  // Wipe and re-fetch strictly for the active user whenever auth user changes
  useEffect(() => {
    if (!user?.id) {
      setMyOrders([]);
      setOrders([]);
      return;
    }
    setMyOrders([]);
    setOrders([]);
    void refreshOrders();
  }, [user?.id, user?.role, refreshOrders]);

  // Real-Time Supabase WebSocket subscription for Owner/Manager/Fulfillment screens
  useEffect(() => {
    const sb = supabase;
    if (!sb || !user?.id || !isStaffRole(user.role)) return;

    const channel = sb
      .channel('utkal-owner-live-orders')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'orders' },
        (payload) => {
          const incoming = mapDbOrder(payload.new as DbOrderRow);
          setOrders((prev) => {
            if (prev.some((o) => o.orderId === incoming.orderId)) return prev;
            return [incoming, ...prev];
          });
          setLatestLiveOrder(incoming);
          playNewOrderChime();
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders' },
        (payload) => {
          const updated = mapDbOrder(payload.new as DbOrderRow);
          setOrders((prev) => prev.map((order) => order.orderId === updated.orderId ? updated : order));
          setMyOrders((prev) => prev.map((order) => order.orderId === updated.orderId ? updated : order));
        }
      )
      .subscribe();

    return () => {
      void sb.removeChannel(channel);
    };
  }, [user?.id, user?.role]);

  const recordOrder = async (order: RecordOrderInput) => {
    if (!supabase || !user?.id) {
      return {
        ok: false,
        error: 'We could not reach the order service. Your bag is unchanged; please try again.',
      };
    }

    const {
      addressLine,
      subtotalINR,
      discountINR = 0,
      shippingINR = 0,
      ...orderDetails
    } = order;
    const createdAt = new Date().toISOString();
    const deliveryAddress = [addressLine, order.city].filter(Boolean).join(', ');
    const localRecord: B2BOrder = {
      ...orderDetails,
      city: deliveryAddress,
      status: 'Pending',
      createdAt,
    };

    try {
      const isBulk = order.orderType === 'bulk';
      const { error } = await supabase.from('orders').insert({
        order_number: order.orderId,
        user_id: user.id,
        account_kind: isBulk ? 'business' : 'personal',
        customer_name: order.contactName || order.businessName,
        customer_phone: order.phone || 'Not provided',
        customer_email: user.email,
        business_name: isBulk ? order.businessName : '',
        gstin: order.gstin || '',
        shipping_address: deliveryAddress,
        pin_code: order.pinCode,
        state_name: order.state,
        items: order.items,
        subtotal_inr: subtotalINR ?? order.totalINR,
        discount_inr: discountINR,
        shipping_inr: shippingINR,
        total_inr: order.totalINR,
        status: 'Received',
      });

      if (error) {
        // Retries and double-clicks reuse the same generated order number.
        // If the first request actually reached Supabase, treat the unique-key
        // collision as a confirmed save instead of creating a duplicate order.
        const isDuplicateKey =
          error.code === '23505' ||
          /duplicate key|unique constraint/i.test(error.message);

        if (isDuplicateKey) {
          const { data: existing } = await supabase
            .from('orders')
            .select('*')
            .eq('order_number', order.orderId)
            .eq('user_id', user.id)
            .maybeSingle();

          if (existing) {
            const confirmed = mapDbOrder(existing as DbOrderRow);
            setMyOrders((prev) =>
              prev.some((o) => o.orderId === confirmed.orderId)
                ? prev
                : [confirmed, ...prev]
            );
            setOrders((prev) =>
              prev.some((o) => o.orderId === confirmed.orderId)
                ? prev
                : [confirmed, ...prev]
            );
            return { ok: true, duplicate: true };
          }
        }

        return {
          ok: false,
          error: 'We could not save this order. Your bag is unchanged; please try again or contact support.',
        };
      }

      setMyOrders((prev) => [localRecord, ...prev]);
      setOrders((prev) => [localRecord, ...prev]);
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: 'A network error prevented us from saving this order. Your bag is unchanged; please try again.',
      };
    }
  };

  const updateOrderStatus = async (
    orderId: string,
    status: OrderStatus
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!supabase || !user?.id) {
      return { ok: false, error: 'A live signed-in staff session is required to update an order.' };
    }
    if (!['owner', 'manager', 'fulfillment'].includes(user.role || '')) {
      return { ok: false, error: 'Your staff role cannot update order status.' };
    }

    const currentOrder =
      orders.find((order) => order.orderId === orderId) ||
      myOrders.find((order) => order.orderId === orderId);

    if (!currentOrder) {
      return {
        ok: false,
        error: 'Refresh the order queue before changing this status.',
      };
    }

    if (!canTransitionOrderStatus(currentOrder.status, status, user.role)) {
      return {
        ok: false,
        error: `This order cannot move from ${currentOrder.status} to ${status}. Refresh the queue if another staff member already updated it.`,
      };
    }

    try {
      const { data, error } = await supabase
        .from('orders')
        .update({ status: toDbStatus(status) })
        .eq('order_number', orderId)
        .eq('status', toDbStatus(currentOrder.status))
        .select('order_number,status')
        .maybeSingle();

      if (error) {
        return { ok: false, error: `${error.message}${error.code ? ` (${error.code})` : ''}` };
      }
      if (!data) {
        return {
          ok: false,
          error:
            'Another staff member may have updated this order first. Refresh the queue and try again.',
        };
      }

      const confirmedStatus = mapDbStatus(data.status);
      setOrders((prev) => prev.map((order) => order.orderId === orderId ? { ...order, status: confirmedStatus } : order));
      setMyOrders((prev) => prev.map((order) => order.orderId === orderId ? { ...order, status: confirmedStatus } : order));
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'A network error prevented the order status update.',
      };
    }
  };

  const cancelOrder = async (
    orderId: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!supabase || !user?.id) {
      return { ok: false, error: 'Please sign in to cancel your order.' };
    }

    const { data, error } = await supabase
      .from('orders')
      .update({ status: 'Cancelled' })
      .eq('order_number', orderId)
      .eq('user_id', user.id)
      .eq('status', 'Received')
      .select('order_number');

    if (error) {
      return {
        ok: false,
        error:
          'Could not cancel order. Please ensure the customer cancel RLS policy is enabled or contact WhatsApp support.',
      };
    }

    if (!data || data.length === 0) {
      return {
        ok: false,
        error:
          'This order can no longer be cancelled online because harvest or dispatch has already started.',
      };
    }

    setMyOrders((prev) =>
      prev.map((o) => (o.orderId === orderId ? { ...o, status: 'Cancelled' } : o))
    );
    setOrders((prev) =>
      prev.map((o) => (o.orderId === orderId ? { ...o, status: 'Cancelled' } : o))
    );
    return { ok: true };
  };

  const seedTestOrders = () => {
    // Disabled in production real-data mode
  };

  const clearOrders = () => {
    setMyOrders([]);
    setOrders([]);
  };

  return (
    <OrdersContext.Provider
      value={{
        orders,
        myOrders,
        latestLiveOrder,
        dismissLiveOrderAlert,
        ordersLoading,
        refreshOrders,
        recordOrder,
        updateOrderStatus,
        cancelOrder,
        seedTestOrders,
        clearOrders,
      }}
    >
      {children}
    </OrdersContext.Provider>
  );
}

export function useOrders() {
  const ctx = useContext(OrdersContext);
  if (!ctx) {
    throw new Error('useOrders must be used within an OrdersProvider');
  }
  return ctx;
}
