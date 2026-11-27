import { supabase } from './supabase';
import type { OrderLineItem, OrderType } from '../context/OrdersContext';

export interface OrderEmailPayload {
  orderId: string;
  orderType: OrderType;
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  businessName?: string;
  gstin?: string;
  city: string;
  state: string;
  pinCode: string;
  schedule?: string;
  totalINR: number;
  items: OrderLineItem[];
}

export interface InquiryEmailPayload {
  inquiryType: string;
  name: string;
  businessName?: string;
  phone: string;
  stateName?: string;
  weeklyVolume?: string;
  message?: string;
}

/**
 * Triggers our server-side Supabase Edge Function (`send-order-email`), which
 * sends branded Resend emails without ever exposing RESEND_API_KEY to the browser.
 * Non-blocking and safe if the Edge Function hasn't been deployed yet.
 */
export async function sendOrderConfirmationEmail(
  payload: OrderEmailPayload
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  try {
    const { data, error } = await supabase.functions.invoke('send-order-email', {
      body: { kind: 'order', ...payload },
    });
    if (error) return { ok: false, error: error.message };
    return { ok: Boolean(data?.ok) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Email trigger skipped',
    };
  }
}

/**
 * Sends an instant Owner alert email via Resend whenever a customer submits
 * a Contact Form message or a 15+ kg/week B2B Chain Quote request.
 */
export async function sendInquiryAlertEmail(
  payload: InquiryEmailPayload
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  try {
    const { data, error } = await supabase.functions.invoke('send-order-email', {
      body: { kind: 'inquiry', ...payload },
    });
    if (error) return { ok: false, error: error.message };
    return { ok: Boolean(data?.ok) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Inquiry email skipped',
    };
  }
}
