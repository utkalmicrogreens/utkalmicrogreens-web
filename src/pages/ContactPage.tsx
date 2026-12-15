import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  PackageSearch,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { INDIAN_STATES } from '../data/products';
import { BRAND_PROMISES } from '../data/policies';
import { supabase } from '../lib/supabase';
import { sendInquiryAlertEmail } from '../lib/emailService';
import { posthog } from '../lib/posthog';
import { useToast } from '../context/ToastContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { WmContainer, WmSurface } from '../components/ui/WatermelonContainer';

type InquiryType = 'home' | 'b2b' | 'sample' | 'delivery';

const INQUIRY_TYPES: { id: InquiryType; label: string }[] = [
  { id: 'home', label: 'Home Order Help' },
  { id: 'b2b', label: 'B2B Bulk Supply' },
  { id: 'sample', label: '₹499 Sample Kit' },
  { id: 'delivery', label: 'Cold-Chain & PIN Query' },
];

const WHATSAPP_DESK_PHONE = '919861000000';

export function ContactPage() {
  const { showToast } = useToast();
  usePageMeta({
    title: 'Contact Bhubaneswar Farm & Dispatch Desk | Utkal Microgreens',
    description:
      'Reach the Utkal Microgreens farm and cold-chain desk in Bhubaneswar for home order support, 6-hour freshness replacement, or B2B wholesale supply.',
    canonicalPath: '/contact',
  });
  const [inquiryType, setInquiryType] = useState<InquiryType>('home');
  const [name, setName] = useState('');
  const [business, setBusiness] = useState('');
  const [stateName, setStateName] = useState('Odisha');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [inquiryRef, setInquiryRef] = useState('');

  const activeInquiryLabel =
    INQUIRY_TYPES.find((t) => t.id === inquiryType)?.label ?? 'General Inquiry';

  const isCommercialIntent = inquiryType === 'b2b' || inquiryType === 'sample';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    if (!name.trim() || !phone.trim()) {
      setSubmitError('Please enter your name and phone number.');
      return;
    }

    if (!supabase) {
      setSubmitError(
        'Our online enquiry service is temporarily unavailable. Your message is still below — please retry or chat with us on WhatsApp.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const refCode = `UG-INQ-${Date.now().toString(36).toUpperCase().slice(-5)}`;
      const { error: dbErr } = await supabase.from('inquiries').insert({
        inquiry_type: inquiryType,
        name: name.trim(),
        business_name: business.trim(),
        phone: phone.trim(),
        state_name: stateName,
        message: `[Ref: ${refCode}] ${message.trim()}`,
      });

      if (dbErr) {
        posthog.logger.error('inquiry save failed', {
          inquiry_type: inquiryType,
          error_code: dbErr.code,
        });
        setSubmitError(
          'Could not save your enquiry right now. Your text is preserved below — please retry or use WhatsApp.'
        );
        return;
      }

      setInquiryRef(refCode);
      setSubmitted(true);
      showToast(`Inquiry recorded (${refCode})`);
      posthog.capture('inquiry_submitted', {
        inquiry_type: inquiryType,
        inquiry_ref: refCode,
        state: stateName,
        has_business_name: Boolean(business.trim()),
      });
      posthog.logger.info('inquiry saved', {
        inquiry_type: inquiryType,
        inquiry_ref: refCode,
      });

      // Send email notification separately without blocking durable confirmation
      void sendInquiryAlertEmail({
        inquiryType: `${activeInquiryLabel} (${refCode})`,
        name: name.trim(),
        businessName: business.trim() || undefined,
        phone: phone.trim(),
        stateName,
        message: `[Ref: ${refCode}] ${message.trim() || 'No additional notes'}`,
      });
    } catch {
      setSubmitError(
        'Network error while sending your message. Your text has been kept — please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappEscalationUrl = useMemo(() => {
    const lines = [
      `Hi ${BRAND_PROMISES.brandName} Desk (${activeInquiryLabel}),`,
      inquiryRef ? `Reference: ${inquiryRef}` : null,
      `Name: ${name || '—'}`,
      ...(business ? [`Business / Kitchen: ${business}`] : []),
      `Phone: ${phone || '—'}`,
      `State: ${stateName}`,
      ...(message ? [`Message: ${message}`] : []),
    ].filter(Boolean);
    return `https://wa.me/${WHATSAPP_DESK_PHONE}?text=${encodeURIComponent(
      lines.join('\n')
    )}`;
  }, [activeInquiryLabel, inquiryRef, name, business, phone, stateName, message]);

  const generalWhatsappUrl = useMemo(() => {
    const greetingByType: Record<InquiryType, string> = {
      home: `Hi ${BRAND_PROMISES.brandName} Support, I need help with a home microgreens order.`,
      b2b: `Hi ${BRAND_PROMISES.brandName} B2B Desk, I would like wholesale rates for our gym / café / kitchen.`,
      sample: `Hi ${BRAND_PROMISES.brandName} Desk, I have a question about the ₹499 Commercial Tasting Kit.`,
      delivery: `Hi ${BRAND_PROMISES.brandName} Dispatch, please confirm chilled delivery availability for my PIN code.`,
    };
    return `https://wa.me/${WHATSAPP_DESK_PHONE}?text=${encodeURIComponent(
      greetingByType[inquiryType]
    )}`;
  }, [inquiryType]);

  const replacementWhatsappUrl = `https://wa.me/${WHATSAPP_DESK_PHONE}?text=${encodeURIComponent(
    `Hi ${BRAND_PROMISES.brandName} Support, I need help with an existing order / 6-hour freshness replacement policy. My Order ID is: `
  )}`;

  const b2bWhatsappUrl = `https://wa.me/${WHATSAPP_DESK_PHONE}?text=${encodeURIComponent(
    `Hi ${BRAND_PROMISES.brandName} B2B Desk, please share your wholesale microgreen rate sheet for our gym / café / kitchen.`
  )}`;

  return (
    <div className="bg-paper">
      {/* 1. CLEAN EDITORIAL HEADER + LIVE RESPONSE SLA */}
      <section className="bg-paper border-b border-line">
        <WmContainer className="py-10 sm:py-14">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-wider text-forest">
              Bhubaneswar Farm &amp; Dispatch Desk · Pan-India Support
            </p>
            <h1 className="mt-2 text-3xl sm:text-5xl font-bold text-ink leading-[1.08] tracking-tight">
              Talk directly to our farm &amp; cold-chain team.
            </h1>
            <p className="mt-4 text-muted text-base sm:text-lg leading-relaxed max-w-2xl">
              Whether you are checking a home punnet delivery, claiming our 6-hour
              freshness replacement SLA, or setting up a recurring gym or café
              supply slot—you speak directly with our team in Bhubaneswar.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-ink">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
                {BRAND_PROMISES.supportHours}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
                {BRAND_PROMISES.responseSla}
              </span>
            </div>
          </div>

          {/* 2. 3 INTENT-FIRST QUICK ACTION CARDS */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Card 1: Existing Order / Freshness SLA */}
            <div className="bg-surface border border-line rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <div className="w-9 h-9 rounded-lg bg-forest-soft text-forest inline-flex items-center justify-center">
                  <PackageSearch className="w-4 h-4" aria-hidden="true" />
                </div>
                <h2 className="mt-3.5 font-bold text-base text-ink">
                  Existing Order or Quality Issue
                </h2>
                <p className="mt-1.5 text-xs text-muted leading-relaxed">
                  Track your chilled crate status live or send a photo within 6
                  hours of delivery for an instant next-cut replacement.
                </p>
              </div>
              <div className="mt-4 pt-3.5 border-t border-line flex flex-wrap gap-2">
                <Link
                  to="/orders"
                  className="text-xs font-bold text-forest hover:text-forest-dark inline-flex items-center gap-1"
                >
                  <span>Track My Order</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
                <span className="text-line">·</span>
                <a
                  href={replacementWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-bold text-terracotta hover:text-terracotta-hover inline-flex items-center gap-1"
                >
                  <span>WhatsApp SLA Desk</span>
                </a>
              </div>
            </div>

            {/* Card 2: B2B Bulk & Commercial Accounts */}
            <div className="bg-surface border border-line rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <div className="w-9 h-9 rounded-lg bg-haldi-soft text-haldi inline-flex items-center justify-center">
                  <Building2 className="w-4 h-4" aria-hidden="true" />
                </div>
                <h2 className="mt-3.5 font-bold text-base text-ink">
                  Gyms, Cafés &amp; B2B Wholesale
                </h2>
                <p className="mt-1.5 text-xs text-muted leading-relaxed">
                  Order a ₹499 tasting flight, calculate weekly wholesale slabs up
                  to 22% off, or request custom 15+ kg/week reserved trays.
                </p>
              </div>
              <div className="mt-4 pt-3.5 border-t border-line flex flex-wrap gap-2">
                <Link
                  to="/gyms-and-kitchens"
                  className="text-xs font-bold text-forest hover:text-forest-dark inline-flex items-center gap-1"
                >
                  <span>Open Bulk Builder</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
                <span className="text-line">·</span>
                <a
                  href={b2bWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-bold text-terracotta hover:text-terracotta-hover inline-flex items-center gap-1"
                >
                  <span>WhatsApp B2B Desk</span>
                </a>
              </div>
            </div>

            {/* Card 3: Direct Farm Desk */}
            <div className="bg-surface border border-line rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <div className="w-9 h-9 rounded-lg bg-forest-soft text-forest inline-flex items-center justify-center">
                  <MapPin className="w-4 h-4" aria-hidden="true" />
                </div>
                <h2 className="mt-3.5 font-bold text-base text-ink">
                  Direct Bhubaneswar Farm Desk
                </h2>
                <ul className="mt-2 space-y-1.5 text-xs text-muted">
                  <li className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-forest shrink-0" aria-hidden="true" />
                    <a href="tel:+919861000000" className="font-semibold text-ink hover:text-forest">
                      +91 98610 00000
                    </a>
                  </li>
                  <li className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-forest shrink-0" aria-hidden="true" />
                    <a href="mailto:desk@utkalgreens.in" className="font-semibold text-ink hover:text-forest">
                      desk@utkalgreens.in
                    </a>
                  </li>
                </ul>
              </div>
              <p className="mt-4 pt-3.5 border-t border-line text-[11px] text-muted leading-snug">
                Patia Indoor Grow Facility, Bhubaneswar, Odisha 751024 · Pan-India cold dispatch
              </p>
            </div>
          </div>
        </WmContainer>
      </section>

      {/* 3. SMART UNIFIED CONTACT FORM + WHATSAPP ESCALATION */}
      <section className="bg-paper">
        <WmContainer className="py-12 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-4 space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-forest">
                Write to Us Directly
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-ink leading-tight">
                Send a message to our dispatch team
              </h2>
              <p className="text-sm text-muted leading-relaxed">
                Pick what you need help with so your message routes straight to
                either our Home Delivery team or our Commercial B2B Desk.
              </p>

              <div className="rounded-xl bg-forest-soft/55 border border-forest/15 p-4 text-xs text-ink leading-relaxed">
                <p className="font-bold text-forest">Need a faster reply?</p>
                <p className="mt-1 text-muted">
                  Most chefs and home buyers prefer WhatsApp for quick PIN checks
                  and harvest cut confirmations.
                </p>
                <a
                  href={generalWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 w-full min-h-[42px] px-4 rounded-lg bg-forest hover:bg-forest-dark text-white font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Chat on WhatsApp Now</span>
                </a>
              </div>
            </div>

            <WmSurface className="lg:col-span-8 p-6 sm:p-8">
              {submitted ? (
                <div className="py-2">
                  <div className="flex items-start gap-3">
                    <CheckCircle2
                      className="w-6 h-6 text-forest shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="text-xl sm:text-2xl font-bold text-ink">
                        Message recorded by our farm desk
                      </h3>
                      {inquiryRef && (
                        <p className="mt-1 text-xs font-mono font-semibold text-forest">
                          Reference: {inquiryRef}
                        </p>
                      )}
                      <p className="mt-1.5 text-sm text-muted leading-relaxed">
                        Thank you, <strong className="text-ink">{name}</strong>.
                        Your <strong className="text-ink">{activeInquiryLabel}</strong>{' '}
                        inquiry ({stateName}) has been saved. Our team will reach
                        out on <strong className="text-ink">{phone}</strong> within
                        2 hours during staffed hours ({BRAND_PROMISES.supportHours}).
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-col sm:flex-row gap-3">
                    <a
                      href={whatsappEscalationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[50px] px-6 rounded-xl bg-forest hover:bg-forest-dark text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Continue on WhatsApp for Faster Reply</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitted(false);
                        setMessage('');
                      }}
                      className="min-h-[50px] px-5 rounded-xl border border-line bg-surface hover:border-forest text-ink font-semibold text-sm transition-colors cursor-pointer"
                    >
                      Send Another Message
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  {/* Inquiry Type Selector */}
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-muted mb-2.5">
                      1. What can we help you with?
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {INQUIRY_TYPES.map((t) => {
                        const active = inquiryType === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setInquiryType(t.id)}
                            className={`min-h-[42px] px-3 py-2 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                              active
                                ? 'bg-forest text-white border-forest'
                                : 'bg-paper text-ink border-line hover:border-forest/60'
                            }`}
                          >
                            {t.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="k-name"
                        className="block text-xs font-semibold text-ink mb-1.5"
                      >
                        Your Name *
                      </label>
                      <input
                        id="k-name"
                        type="text"
                        required
                        placeholder="e.g. Priya Patnaik"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full min-h-[46px] bg-paper border border-line rounded-lg px-3.5 text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:border-forest"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="k-phone"
                        className="block text-xs font-semibold text-ink mb-1.5"
                      >
                        Phone / WhatsApp Number *
                      </label>
                      <input
                        id="k-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98610 XXXXX"
                        className="w-full min-h-[46px] bg-paper border border-line rounded-lg px-3.5 text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:border-forest"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="k-biz"
                        className="block text-xs font-semibold text-ink mb-1.5"
                      >
                        {isCommercialIntent
                          ? 'Gym / Café / Restaurant Name *'
                          : 'Business Name (optional)'}
                      </label>
                      <input
                        id="k-biz"
                        type="text"
                        required={isCommercialIntent}
                        placeholder={
                          isCommercialIntent
                            ? 'e.g. Ironwood Fitness / Kalinga Roasters'
                            : 'Leave blank for home orders'
                        }
                        value={business}
                        onChange={(e) => setBusiness(e.target.value)}
                        className="w-full min-h-[46px] bg-paper border border-line rounded-lg px-3.5 text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:border-forest"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="k-state"
                        className="block text-xs font-semibold text-ink mb-1.5"
                      >
                        State (India)
                      </label>
                      <select
                        id="k-state"
                        value={stateName}
                        onChange={(e) => setStateName(e.target.value)}
                        className="w-full min-h-[46px] bg-paper border border-line rounded-lg pl-3.5 pr-9 text-sm text-ink appearance-none focus:outline-none focus:border-forest"
                      >
                        {INDIAN_STATES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="k-msg"
                      className="block text-xs font-semibold text-ink mb-1.5"
                    >
                      {inquiryType === 'home'
                        ? 'Order ID or Question'
                        : 'Varieties, Weekly Weight or PIN Code Details'}
                    </label>
                    <textarea
                      id="k-msg"
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={
                        inquiryType === 'home'
                          ? 'Share your Order ID or tell us how we can help.'
                          : 'Tell us your PIN code, preferred varieties, or weekly kg estimate.'
                      }
                      className="w-full bg-paper border border-line rounded-lg px-3.5 py-3 text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:border-forest"
                    />
                  </div>

                  {submitError && (
                    <p
                      role="alert"
                      className="text-xs font-semibold text-terracotta bg-terracotta-soft border border-terracotta/25 rounded-lg px-3.5 py-2.5"
                    >
                      {submitError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto min-h-[54px] px-8 rounded-xl bg-terracotta hover:bg-terracotta-hover disabled:opacity-60 text-white font-bold text-base shadow-[0_8px_20px_rgba(184,59,26,0.22)] active:scale-[0.98] transition-all cursor-pointer"
                  >
                    {submitting ? 'Saving your message…' : 'Send Message to Farm Desk'}
                  </button>
                </form>
              )}
            </WmSurface>
          </div>
        </WmContainer>
      </section>
    </div>
  );
}
