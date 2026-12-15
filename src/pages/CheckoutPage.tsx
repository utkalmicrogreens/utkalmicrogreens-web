import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Check,
  Copy,
  ShieldCheck,
  Tag,
  Truck,
  User,
  X,
} from 'lucide-react';
import { formatINR, INDIAN_STATES, PACK_LABELS } from '../data/products';
import { FREE_DELIVERY_THRESHOLD_INR, useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { useLocationPin } from '../context/LocationContext';
import { OrderType, useOrders } from '../context/OrdersContext';
import {
  sendOrderConfirmationEmail,
  type OrderEmailPayload,
} from '../lib/emailService';
import { validateEmail } from '../lib/emailValidator';
import { buildOrderTotals } from '../lib/pricing';
import { CHECKOUT_PAYMENT_MODEL } from '../lib/orderLifecycle';
import { PaymentBadges } from '../components/icons/PaymentBadges';
import { WmContainer, WmSurface } from '../components/ui/WatermelonContainer';

interface OrderConfirmation {
  orderId: string;
  orderType: OrderType;
  recipientLabel: string;
  city: string;
  state: string;
  pinCode: string;
  subtotalINR: number;
  discountINR: number;
  shippingINR: number;
  totalINR: number;
  summaryText: string;
}

type EmailStatus = 'idle' | 'sending' | 'sent' | 'failed' | 'duplicate';

function createOrderNumber(): string {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const suffix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase()
      : Math.random().toString(36).slice(2, 8).toUpperCase();
  return `UG-${date}-${suffix}`;
}

export function CheckoutPage() {
  const { items, pricing, subtotalINR, clearCart } = useCart();
  const { user } = useAuth();
  const { coupons } = useCatalog();
  const { pinCode: savedPin } = useLocationPin();
  const { recordOrder } = useOrders();

  const isBulk = user?.accountKind === 'business';
  const orderType: OrderType = isBulk ? 'bulk' : 'solo';

  const [contactName, setContactName] = useState(() =>
    !isBulk && user?.businessName ? user.businessName : ''
  );
  const [businessName, setBusinessName] = useState(() =>
    isBulk && user?.businessName ? user.businessName : ''
  );
  const [businessType, setBusinessType] = useState(() =>
    isBulk && user?.businessType ? user.businessType : 'Gym / Fitness Studio'
  );
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(() => user?.email || '');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('Odisha');
  const [pinCode, setPinCode] = useState(() => savedPin || '');
  const [gstin, setGstin] = useState('');
  const [schedule, setSchedule] = useState('One-time order');
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<OrderConfirmation | null>(null);
  const [copied, setCopied] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [couponError, setCouponError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [emailStatus, setEmailStatus] = useState<EmailStatus>('idle');
  const [emailError, setEmailError] = useState('');
  const emailPayloadRef = useRef<OrderEmailPayload | null>(null);
  const submitLockRef = useRef(false);
  const orderNumberRef = useRef<string>(createOrderNumber());

  const appliedCoupon = appliedCouponCode
    ? coupons.find((c) => c.code === appliedCouponCode && c.active) || null
    : null;
  const discountINR =
    appliedCoupon && subtotalINR >= appliedCoupon.minOrderINR
      ? Math.round((subtotalINR * appliedCoupon.discountPercent) / 100)
      : 0;
  const itemsAfterCouponINR = Math.max(0, subtotalINR - discountINR);
  const deliveryFeeINR =
    itemsAfterCouponINR === 0 || itemsAfterCouponINR >= FREE_DELIVERY_THRESHOLD_INR
      ? 0
      : pricing.deliveryFeeEstimateINR;
  const orderTotals = useMemo(
    () =>
      buildOrderTotals({
        listSubtotalINR: pricing.listSubtotalINR,
        offerSavingsINR: pricing.offerSavingsINR,
        couponDiscountINR: discountINR,
        deliveryFeeINR,
      }),
    [pricing.listSubtotalINR, pricing.offerSavingsINR, discountINR, deliveryFeeINR]
  );
  const finalTotalINR = orderTotals.totalINR;

  // Real-time forgiving inline validation checks (Postel's Law)
  const phoneDigits = phone.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
  const isPhoneValid = /^[6-9]\d{9}$/.test(phoneDigits);
  const isPinValid = /^[1-8]\d{5}$/.test(pinCode.trim());
  const emailCheck = email.trim() ? validateEmail(email) : null;
  const isEmailValid = Boolean(emailCheck?.valid && !emailCheck.suggestion);
  const isGstinValid = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(
    gstin.trim()
  );

  const handleApplyCoupon = () => {
    setCouponError('');
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    const found = coupons.find((c) => c.code === code && c.active);
    if (!found) {
      setCouponError('Invalid or inactive promo code.');
      return;
    }
    if (subtotalINR < found.minOrderINR) {
      setCouponError(
        `Minimum order of ${formatINR(found.minOrderINR)} required for ${found.code}.`
      );
      return;
    }
    setAppliedCouponCode(found.code);
    setCouponInput('');
  };

  // Sync defaults if user switches accounts
  useEffect(() => {
    if (!user) return;
    if (!email) setEmail(user.email);
    if (user.accountKind === 'business') {
      if (!businessName) setBusinessName(user.businessName);
      if (user.businessType) setBusinessType(user.businessType);
    } else {
      if (!contactName) setContactName(user.businessName);
    }
  }, [user?.email, user?.accountKind]);

  const deliverConfirmationEmail = async (payload: OrderEmailPayload) => {
    setEmailStatus('sending');
    setEmailError('');
    const result = await sendOrderConfirmationEmail(payload);
    if (result.ok) {
      setEmailStatus('sent');
      return;
    }
    setEmailStatus('failed');
    setEmailError(result.error || 'The email service did not confirm delivery.');
  };

  if (confirmed) {
    return (
      <WmContainer className="max-w-3xl py-10 sm:py-16">
        {/* 3-Step Checkout Progress Bar (Step 3 Complete) */}
        <ol
          aria-label="Checkout progress"
          className="mb-8 flex items-center justify-between gap-2 text-xs font-semibold"
        >
          <li className="flex items-center gap-1.5 text-forest whitespace-nowrap">
            <span className="w-6 h-6 rounded-full bg-forest text-white inline-flex items-center justify-center shrink-0">
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <span className="sm:hidden">Bag</span>
            <span className="hidden sm:inline">Harvest Bag</span>
          </li>
          <li className="flex-1 h-0.5 bg-forest" aria-hidden="true" />
          <li className="flex items-center gap-1.5 text-forest whitespace-nowrap">
            <span className="w-6 h-6 rounded-full bg-forest text-white inline-flex items-center justify-center shrink-0">
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <span>Delivery</span>
          </li>
          <li className="flex-1 h-0.5 bg-forest" aria-hidden="true" />
          <li className="flex items-center gap-1.5 text-forest whitespace-nowrap">
            <span className="w-6 h-6 rounded-full bg-forest text-white inline-flex items-center justify-center shrink-0">
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <span>Request sent</span>
          </li>
        </ol>

        <WmSurface className="p-6 sm:p-10 ug-fade-up">
          <div className="flex items-center gap-3.5 text-forest">
            <svg
              viewBox="0 0 40 40"
              className="w-10 h-10 shrink-0"
              aria-hidden="true"
            >
              <circle
                cx="20"
                cy="20"
                r="17"
                fill="var(--color-forest-soft)"
                stroke="var(--color-forest)"
                strokeWidth="2.2"
                className="ug-stroke-draw"
              />
              <path
                d="M12.5 20.5 L17.8 25.5 L27.8 14.8"
                fill="none"
                stroke="var(--color-forest)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="ug-stroke-draw"
                style={{ animationDelay: '140ms' }}
              />
            </svg>
            <h1 className="text-2xl sm:text-3xl font-semibold text-ink">
              {confirmed.orderType === 'solo'
                ? CHECKOUT_PAYMENT_MODEL.confirmationTitleSolo
                : CHECKOUT_PAYMENT_MODEL.confirmationTitleBulk}
            </h1>
          </div>

          <p className="mt-4 text-muted text-sm leading-relaxed">
            Reference{' '}
            <strong className="text-ink tabular-nums">{confirmed.orderId}</strong>{' '}
            for <strong className="text-ink">{confirmed.recipientLabel}</strong> (
            {confirmed.city}, {confirmed.state} — {confirmed.pinCode}).{' '}
            {CHECKOUT_PAYMENT_MODEL.confirmationDetail}
          </p>

          <div className="mt-4 rounded-xl bg-forest-soft/45 border border-forest/15 px-4 py-3 text-xs text-forest">
            <p className="inline-flex items-center gap-1.5 font-semibold">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>{CHECKOUT_PAYMENT_MODEL.label}</span>
            </p>
            <ol className="mt-2 grid gap-1.5 sm:grid-cols-3">
              {CHECKOUT_PAYMENT_MODEL.steps.map((step, index) => (
                <li key={step} className="flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-forest text-white text-[10px] font-bold inline-flex items-center justify-center shrink-0 tabular-nums">
                    {index + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <div
            className={`mt-4 rounded-lg border px-3.5 py-2.5 text-xs ${
              emailStatus === 'failed'
                ? 'bg-terracotta/8 border-terracotta/25 text-terracotta'
                : 'bg-paper border-line text-muted'
            }`}
            role={emailStatus === 'failed' ? 'alert' : 'status'}
          >
            {emailStatus === 'sending' && (
              <span>Sending your confirmation email…</span>
            )}
            {emailStatus === 'sent' && (
              <span>
                Confirmation email sent to{' '}
                <strong className="text-ink">{email.trim() || user?.email}</strong>.
              </span>
            )}
            {emailStatus === 'duplicate' && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  This order was already saved earlier, so we did not create
                  another one or send a second email automatically.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (emailPayloadRef.current) {
                      void deliverConfirmationEmail(emailPayloadRef.current);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 font-semibold text-forest hover:border-forest cursor-pointer"
                >
                  Send confirmation email
                </button>
              </div>
            )}
            {emailStatus === 'failed' && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span title={emailError || undefined}>
                  <strong className="font-semibold">Your order is saved.</strong>{' '}
                  The confirmation email could not be sent right now. Our team
                  can still see your order, and retrying only resends the email —
                  it will not create another order.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (emailPayloadRef.current) {
                      void deliverConfirmationEmail(emailPayloadRef.current);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-terracotta/30 bg-surface px-3 py-1.5 font-semibold text-terracotta hover:border-terracotta cursor-pointer"
                >
                  Retry email
                </button>
              </div>
            )}
            {emailStatus === 'idle' && (
              <span>Your order is saved. Email notification was not started.</span>
            )}
          </div>

          <dl className="mt-4 rounded-lg border border-line bg-paper px-4 py-3 text-xs">
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Subtotal</dt>
              <dd className="font-semibold text-ink tabular-nums">
                {formatINR(confirmed.subtotalINR)}
              </dd>
            </div>
            {confirmed.discountINR > 0 && (
              <div className="mt-1.5 flex justify-between gap-4 text-forest">
                <dt>Offer savings &amp; promo</dt>
                <dd className="font-semibold tabular-nums">
                  -{formatINR(confirmed.discountINR)}
                </dd>
              </div>
            )}
            <div className="mt-1.5 flex justify-between gap-4">
              <dt className="text-muted">Chilled delivery</dt>
              <dd className="font-semibold text-forest tabular-nums">
                {confirmed.shippingINR === 0
                  ? 'Free'
                  : formatINR(confirmed.shippingINR)}
              </dd>
            </div>
            <div className="mt-2 flex justify-between gap-4 border-t border-line pt-2">
              <dt className="font-semibold text-ink">Total due on delivery</dt>
              <dd className="font-semibold text-ink tabular-nums">
                {formatINR(confirmed.totalINR)}
              </dd>
            </div>
          </dl>

          <div className="mt-6">
            <label
              htmlFor="order-summary-copy"
              className="block text-xs font-semibold text-muted uppercase tracking-wider mb-2"
            >
              Order summary ({formatINR(confirmed.totalINR)})
            </label>
            <textarea
              id="order-summary-copy"
              readOnly
              rows={9}
              value={confirmed.summaryText}
              className="w-full bg-paper border border-line rounded-lg p-3.5 font-mono text-xs text-ink"
            />
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(confirmed.summaryText);
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1800);
              }}
              className="inline-flex items-center gap-2 bg-terracotta hover:bg-terracotta-hover text-white font-semibold text-sm px-5 py-3 rounded-lg transition-colors cursor-pointer"
            >
              <Copy className="w-4 h-4" aria-hidden="true" />
              <span>{copied ? 'Copied summary' : 'Copy order summary'}</span>
            </button>

            <Link
              to="/orders"
              className="inline-flex items-center gap-2 bg-forest hover:bg-forest-dark text-white font-semibold text-sm px-5 py-3 rounded-lg transition-colors"
            >
              <span>Track Order</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>

            <Link
              to="/shop"
              className="border border-line bg-paper hover:border-forest text-ink font-semibold text-sm px-5 py-3 rounded-lg transition-colors"
            >
              Continue shopping
            </Link>
          </div>
        </WmSurface>
      </WmContainer>
    );
  }

  if (items.length === 0) {
    return (
      <WmContainer className="max-w-4xl py-20">
        <h1 className="text-3xl font-semibold text-ink">Checkout</h1>
        <p className="mt-3 text-muted">
          Your harvest bag is currently empty. Add micro-green varieties before
          checking out.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-block bg-terracotta hover:bg-terracotta-hover text-white font-semibold text-sm px-6 py-3 rounded-lg transition-colors"
        >
          Go to shop
        </Link>
      </WmContainer>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!user) {
      setError('Please sign in before placing an order.');
      return;
    }

    if (!contactName.trim() || !phone.trim()) {
      setError('Please enter your full name and phone number.');
      return;
    }

    if (isBulk && !businessName.trim()) {
      setError('Please enter your business name for a Bulk / B2B order.');
      return;
    }

    if (email.trim()) {
      const check = validateEmail(email);
      if (!check.valid) {
        setError(check.error || 'Please enter a valid email address.');
        return;
      }
    }

    if (!/^\d{6}$/.test(pinCode.trim())) {
      setError('Please enter a valid 6-digit Indian PIN code.');
      return;
    }

    if (!addressLine.trim() || !city.trim()) {
      setError('Please enter your street address and city.');
      return;
    }

    const orderId = orderNumberRef.current;

    const lines = pricing.lines
      .map((line) => {
        const badgePart = line.offerBadge ? ` [${line.offerBadge}]` : '';
        return `- ${line.product.name} (${PACK_LABELS[line.item.packSize]})${badgePart} × ${line.item.quantity} = ${formatINR(line.lineFinalTotalINR)}`;
      })
      .join('\n');

    const inferredSchedule = pricing.lines.some((l) => l.cadence === 'twice-weekly')
      ? 'Twice-weekly supply'
      : pricing.lines.some((l) => l.cadence === 'weekly')
      ? 'Weekly auto-harvest'
      : 'One-time order';
    const finalSchedule = isBulk ? schedule : inferredSchedule;
    const finalBusinessName = isBulk ? businessName.trim() : contactName.trim();
    const finalBusinessType = isBulk ? businessType : 'Personal / Home';

    const summaryText = [
      `Utkal Microgreens — ${isBulk ? 'Bulk / B2B Order Request' : 'Home Order Request'} (${orderId})`,
      `Payment: ${CHECKOUT_PAYMENT_MODEL.label} (no online payment collected)`,
      isBulk ? `Business: ${finalBusinessName} (${finalBusinessType})` : null,
      `Customer: ${contactName.trim()} | Phone: ${phone.trim()}${email ? ` | Email: ${email.trim()}` : ''}`,
      `Delivery (India): ${addressLine.trim()}, ${city.trim()}, ${stateName} - ${pinCode.trim()}`,
      isBulk && gstin.trim() ? `GSTIN: ${gstin.trim()}` : null,
      `Schedule: ${finalSchedule}`,
      ``,
      `Items:`,
      lines,
      ``,
      pricing.offerSavingsINR > 0
        ? `Offer Savings: -${formatINR(pricing.offerSavingsINR)}`
        : null,
      discountINR > 0 && appliedCoupon
        ? `Promo (${appliedCoupon.code}): -${formatINR(discountINR)}`
        : null,
      `Delivery: ${orderTotals.shippingINR === 0 ? 'Free' : formatINR(orderTotals.shippingINR)}`,
      `Total due on delivery: ${formatINR(orderTotals.totalINR)} (0% GST — Fresh Produce)`,
    ]
      .filter((l) => l !== null)
      .join('\n');

    const orderItems = pricing.lines.map((line) => ({
      productId: line.product.id,
      productName: line.product.name,
      packSize: line.item.packSize,
      quantity: line.item.quantity,
      unitPriceINR: line.effectiveUnitPriceINR,
      cadence: line.cadence,
      offerBadge: line.offerBadge || undefined,
    }));

    if (submitLockRef.current) return;
    submitLockRef.current = true;
    setSubmitting(true);

    try {
      const savedOrder = await recordOrder({
        orderId,
        orderType,
        businessName: finalBusinessName,
        businessType: finalBusinessType,
        contactName: contactName.trim(),
        phone: phone.trim(),
        gstin: isBulk && gstin.trim() ? gstin.trim() : undefined,
        city: city.trim(),
        addressLine: addressLine.trim(),
        state: stateName,
        pinCode: pinCode.trim(),
        schedule: finalSchedule,
        totalINR: orderTotals.totalINR,
        subtotalINR: orderTotals.subtotalINR,
        discountINR: orderTotals.discountINR,
        shippingINR: orderTotals.shippingINR,
        items: orderItems,
      });

      if (!savedOrder.ok) {
        setError(savedOrder.error || 'We could not save your order. Please try again.');
        return;
      }

      const emailPayload: OrderEmailPayload = {
        orderId,
        orderType,
        customerName: contactName.trim(),
        customerEmail: email.trim() || user.email,
        customerPhone: phone.trim(),
        businessName: isBulk ? finalBusinessName : undefined,
        gstin: isBulk && gstin.trim() ? gstin.trim() : undefined,
        city: `${addressLine.trim()}, ${city.trim()}`,
        state: stateName,
        pinCode: pinCode.trim(),
        schedule: finalSchedule,
        totalINR: orderTotals.totalINR,
        items: orderItems,
      };
      emailPayloadRef.current = emailPayload;

      setConfirmed({
        orderId,
        orderType,
        recipientLabel: finalBusinessName,
        city: city.trim(),
        state: stateName,
        pinCode: pinCode.trim(),
        subtotalINR: orderTotals.subtotalINR,
        discountINR: orderTotals.discountINR,
        shippingINR: orderTotals.shippingINR,
        totalINR: orderTotals.totalINR,
        summaryText,
      });
      clearCart();

      if (savedOrder.duplicate) {
        // The order already existed from an earlier attempt; never send a
        // second confirmation email for the same reference.
        setEmailStatus('duplicate');
      } else {
        // Email delivery is deliberately separate from order creation: a failed
        // notification can be retried without inserting another order.
        void deliverConfirmationEmail(emailPayload);
      }
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <WmContainer className="py-10 sm:py-14">
      {/* 3-Step Visual Checkout Progress Bar */}
      <ol
        aria-label="Checkout progress"
        className="mb-7 max-w-2xl flex items-center justify-between gap-2 text-xs font-semibold"
      >
        <li className="flex items-center gap-1.5 text-forest whitespace-nowrap">
          <span className="w-6 h-6 rounded-full bg-forest text-white inline-flex items-center justify-center shrink-0">
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
          <Link to="/cart" className="hover:underline">
            <span className="sm:hidden">Bag</span>
            <span className="hidden sm:inline">Harvest Bag</span>
          </Link>
        </li>
        <li className="flex-1 h-0.5 bg-forest" aria-hidden="true" />
        <li className="flex items-center gap-1.5 text-ink whitespace-nowrap">
          <span className="w-6 h-6 rounded-full bg-terracotta text-white inline-flex items-center justify-center shrink-0 tabular-nums">
            2
          </span>
          <span>Delivery</span>
        </li>
        <li className="flex-1 h-0.5 bg-line" aria-hidden="true" />
        <li className="flex items-center gap-1.5 text-muted whitespace-nowrap">
          <span className="w-6 h-6 rounded-full bg-stone border border-line text-muted inline-flex items-center justify-center shrink-0 tabular-nums">
            3
          </span>
          <span>Request</span>
        </li>
      </ol>

      <div className="max-w-2xl">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-forest-soft border border-forest/15 text-forest text-xs font-semibold mb-3">
          {isBulk ? (
            <>
              <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Business / Bulk Account</span>
            </>
          ) : (
            <>
              <User className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Personal / Home Account</span>
            </>
          )}
        </div>
        <h1 className="text-3xl sm:text-4xl font-semibold text-ink">
          {isBulk ? 'Bulk Order Checkout' : 'Checkout'}
        </h1>
        <p className="mt-2 text-sm text-muted">
          {isBulk
            ? 'Chilled 2°C–4°C commercial delivery across India with optional GSTIN and recurring supply scheduling.'
            : 'Fast 1-step home delivery across India. Cut fresh at 5:00 AM and packed dry at 2°C–4°C.'}
        </p>
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-forest/15 bg-forest-soft/45 px-3.5 py-2.5 text-xs text-forest">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            <strong>{CHECKOUT_PAYMENT_MODEL.label}.</strong>{' '}
            {CHECKOUT_PAYMENT_MODEL.summary} {CHECKOUT_PAYMENT_MODEL.detail}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        <WmSurface className="lg:col-span-7 space-y-6 p-6 sm:p-8">
          <h2 className="text-xl font-semibold text-ink">
            {isBulk ? 'Contact & business details' : 'Your contact details'}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="c-name" className="block text-xs font-semibold mb-1.5">
                Full name *
              </label>
              <input
                id="c-name"
                type="text"
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="e.g. Rohit Panda"
                className="w-full bg-paper border border-line rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-forest"
              />
            </div>

            <div>
              <label htmlFor="c-phone" className="block text-xs font-semibold mb-1.5">
                Phone number (India) *
              </label>
              <div className="relative">
                <input
                  id="c-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full bg-paper border border-line rounded-lg pl-3.5 pr-9 py-2.5 text-sm focus:outline-none focus:border-forest"
                />
                {isPhoneValid && (
                  <Check
                    className="w-4 h-4 text-forest absolute right-3 top-1/2 -translate-y-1/2 ug-badge-pop"
                    aria-label="Valid Indian phone number"
                  />
                )}
              </div>
            </div>

            <div className={isBulk ? '' : 'sm:col-span-2'}>
              <label htmlFor="c-email" className="block text-xs font-semibold mb-1.5">
                Email address (for harvest updates)
              </label>
              <div className="relative">
                <input
                  id="c-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.in"
                  className="w-full bg-paper border border-line rounded-lg pl-3.5 pr-9 py-2.5 text-sm focus:outline-none focus:border-forest"
                />
                {isEmailValid && (
                  <Check
                    className="w-4 h-4 text-forest absolute right-3 top-1/2 -translate-y-1/2 ug-badge-pop"
                    aria-label="Valid email"
                  />
                )}
              </div>
            </div>

            {/* Business-only fields */}
            {isBulk && (
              <>
                <div>
                  <label htmlFor="c-biz" className="block text-xs font-semibold mb-1.5">
                    Business name *
                  </label>
                  <input
                    id="c-biz"
                    type="text"
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g. Kalinga Barbell & Café"
                    className="w-full bg-paper border border-line rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-forest"
                  />
                </div>

                <div>
                  <label htmlFor="c-type" className="block text-xs font-semibold mb-1.5">
                    Business type
                  </label>
                  <select
                    id="c-type"
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                    className="w-full h-10 py-0 bg-paper border border-line rounded-lg px-3 text-sm focus:outline-none focus:border-forest"
                  >
                    <option>Gym / Fitness Studio</option>
                    <option>Café / Smoothie Bar</option>
                    <option>Restaurant / Hotel</option>
                    <option>Cloud Kitchen / Caterer</option>
                    <option>Other Business</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="c-gstin" className="block text-xs font-semibold mb-1.5">
                    GSTIN (optional)
                  </label>
                  <div className="relative">
                    <input
                      id="c-gstin"
                      type="text"
                      maxLength={15}
                      value={gstin}
                      onChange={(e) => setGstin(e.target.value.toUpperCase())}
                      placeholder="15-character GSTIN"
                      className="w-full bg-paper border border-line rounded-lg pl-3.5 pr-9 py-2.5 text-sm uppercase focus:outline-none focus:border-forest"
                    />
                    {isGstinValid && (
                      <Check
                        className="w-4 h-4 text-forest absolute right-3 top-1/2 -translate-y-1/2 ug-badge-pop"
                        aria-label="Valid GSTIN"
                      />
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          <h2 className="text-xl font-semibold text-ink pt-4 border-t border-line">
            Delivery address (India)
          </h2>

          <div className="space-y-4">
            <div>
              <label htmlFor="c-addr" className="block text-xs font-semibold mb-1.5">
                {isBulk
                  ? 'Building / Kitchen / Street address *'
                  : 'House / Flat / Street / Area *'}
              </label>
              <input
                id="c-addr"
                type="text"
                required
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                className="w-full bg-paper border border-line rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-forest"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="c-city" className="block text-xs font-semibold mb-1.5">
                  City *
                </label>
                <input
                  id="c-city"
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full bg-paper border border-line rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-forest"
                />
              </div>

              <div>
                <label htmlFor="c-state" className="block text-xs font-semibold mb-1.5">
                  State / UT *
                </label>
                <select
                  id="c-state"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full h-10 py-0 bg-paper border border-line rounded-lg px-3 text-sm focus:outline-none focus:border-forest"
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="c-pin" className="block text-xs font-semibold mb-1.5">
                  PIN code *
                </label>
                <div className="relative">
                  <input
                    id="c-pin"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="6 digits"
                    className="w-full bg-paper border border-line rounded-lg pl-3.5 pr-9 py-2.5 text-sm tabular-nums focus:outline-none focus:border-forest"
                  />
                  {isPinValid && (
                    <Check
                      className="w-4 h-4 text-forest absolute right-3 top-1/2 -translate-y-1/2 ug-badge-pop"
                      aria-label="Valid 6-digit Indian PIN code"
                    />
                  )}
                </div>
              </div>
            </div>

            {isBulk && (
              <div>
                <label htmlFor="c-sched" className="block text-xs font-semibold mb-1.5">
                  Supply frequency
                </label>
                <select
                  id="c-sched"
                  value={schedule}
                  onChange={(e) => setSchedule(e.target.value)}
                  className="w-full h-10 py-0 bg-paper border border-line rounded-lg px-3 text-sm focus:outline-none focus:border-forest"
                >
                  <option>One-time order</option>
                  <option>Weekly recurring supply</option>
                  <option>Twice-weekly recurring supply</option>
                </select>
              </div>
            )}
          </div>

          {error && (
            <p className="text-sm font-medium text-terracotta" role="alert">
              {error}
            </p>
          )}
        </WmSurface>

        <WmSurface className="lg:col-span-5 p-6 sm:p-8">
          <h2 className="text-xl font-semibold text-ink">Order summary</h2>

          <ul className="mt-5 divide-y divide-line border-t border-b border-line text-sm">
            {pricing.lines.map((line) => (
              <li
                key={line.key}
                className="py-3.5 flex justify-between gap-4"
              >
                <div>
                  <p className="font-medium text-ink">
                    {line.product.name} ({line.item.packSize})
                  </p>
                  <p className="text-xs text-muted">
                    Qty: {line.item.quantity}
                    {line.offerBadge ? ` · ${line.offerBadge}` : ''}
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="font-semibold text-ink">
                    {formatINR(line.lineFinalTotalINR)}
                  </p>
                  {line.lineFinalTotalINR < line.lineListTotalINR && (
                    <p className="text-[11px] text-muted line-through">
                      {formatINR(line.lineListTotalINR)}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {/* Promo Code */}
          <div className="mt-4 pt-4 border-t border-line">
            {appliedCoupon && discountINR > 0 ? (
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-forest-soft border border-forest/20 text-xs text-forest">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {appliedCoupon.code} applied (-{appliedCoupon.discountPercent}%)
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setAppliedCouponCode(null)}
                  aria-label="Remove promo code"
                  className="text-forest hover:text-terracotta cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => {
                      setCouponInput(e.target.value.toUpperCase());
                      if (couponError) setCouponError('');
                    }}
                    placeholder="Promo code (e.g. FRESH10)"
                    aria-label="Promo code"
                    className="flex-1 min-w-0 bg-paper border border-line rounded-lg px-3 py-2 text-xs uppercase text-ink focus:outline-none focus:border-forest"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="px-3.5 py-2 rounded-lg border border-line bg-paper hover:border-forest text-xs font-semibold text-ink cursor-pointer shrink-0"
                  >
                    Apply
                  </button>
                </div>
                {couponError && (
                  <p className="mt-1.5 text-xs text-terracotta font-medium">
                    {couponError}
                  </p>
                )}
              </div>
            )}
          </div>

          <dl className="mt-4 space-y-2 text-xs text-muted">
            {pricing.offerSavingsINR > 0 && (
              <>
                <div className="flex justify-between">
                  <dt>List subtotal</dt>
                  <dd className="tabular-nums line-through">
                    {formatINR(pricing.listSubtotalINR)}
                  </dd>
                </div>
                <div className="flex justify-between text-forest font-semibold">
                  <dt>
                    {pricing.sampleKitDiscountINR > 0
                      ? 'Commercial Tasting Kit savings'
                      : pricing.volumeTier.discountPct > 0
                      ? `${pricing.volumeTier.name} bulk (-${pricing.volumeTier.discountPct}%)`
                      : 'Weekly auto-harvest (-10%)'}
                  </dt>
                  <dd className="tabular-nums">
                    -{formatINR(pricing.offerSavingsINR)}
                  </dd>
                </div>
              </>
            )}
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd className="tabular-nums text-ink font-semibold">
                {formatINR(subtotalINR)}
              </dd>
            </div>
            {discountINR > 0 && (
              <div className="flex justify-between text-forest font-semibold">
                <dt>Promo discount</dt>
                <dd className="tabular-nums">-{formatINR(discountINR)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt>Chilled Delivery (est.)</dt>
              <dd className="font-semibold text-forest tabular-nums">
                {orderTotals.shippingINR === 0
                  ? 'Free'
                  : formatINR(orderTotals.shippingINR)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt>Payment</dt>
              <dd className="font-semibold text-forest">
                {CHECKOUT_PAYMENT_MODEL.label}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt>GST (Fresh produce)</dt>
              <dd>0% (Exempt)</dd>
            </div>
          </dl>

          <div className="mt-4 pt-4 border-t border-line flex justify-between items-baseline">
            <span className="text-sm font-semibold text-ink">
              Total due on delivery
            </span>
            <span className="text-2xl font-semibold text-ink tabular-nums">
              {formatINR(finalTotalINR)}
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-6 w-full bg-terracotta hover:bg-terracotta-hover disabled:opacity-60 text-white font-semibold text-sm px-6 py-3.5 rounded-xl transition-colors cursor-pointer active:scale-[0.99]"
          >
            {submitting
              ? 'Saving order request…'
              : `${isBulk ? CHECKOUT_PAYMENT_MODEL.ctaBulk : CHECKOUT_PAYMENT_MODEL.ctaSolo} · ${formatINR(finalTotalINR)}`}
          </button>

          <p className="mt-2 text-[11px] text-muted text-center">
            {CHECKOUT_PAYMENT_MODEL.shortNote}
          </p>

          <div className="mt-4 pt-4 border-t border-line">
            <PaymentBadges compact caption="Pay on delivery via" />
          </div>

          <div className="mt-4 space-y-2 text-xs text-muted">
            <p className="flex items-center gap-2">
              <Truck className="w-3.5 h-3.5 text-forest shrink-0" aria-hidden="true" />
              <span>Cut fresh at 5:00 AM and packed dry at 2°C–4°C.</span>
            </p>
            <p className="flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-forest shrink-0" aria-hidden="true" />
              <span>100% freshness replacement guarantee across India.</span>
            </p>
          </div>
        </WmSurface>
      </form>
    </WmContainer>
  );
}
