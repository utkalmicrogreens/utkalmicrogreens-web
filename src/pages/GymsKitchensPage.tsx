import { useMemo, useState } from 'react';
import {
  ArrowDown,
  BadgePercent,
  Building2,
  Calculator,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  FileText,
  MessageCircle,
  Minus,
  PackageCheck,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
  Truck,
} from 'lucide-react';
import { formatINR } from '../data/products';
import {
  getActiveWholesaleTier,
  getNextWholesaleTier,
  SAMPLE_KIT_IDS,
  SAMPLE_KIT_PRICE_INR,
  WHOLESALE_TIERS,
} from '../lib/pricing';
import { supabase } from '../lib/supabase';
import { sendInquiryAlertEmail } from '../lib/emailService';
import { posthog } from '../lib/posthog';
import { useCatalog } from '../context/CatalogContext';
import { useCart } from '../context/CartContext';
import { useReviews } from '../context/ReviewsContext';
import { useToast } from '../context/ToastContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { WmContainer, WmSurface } from '../components/ui/WatermelonContainer';
import {
  ColdChainBoxIcon,
  FreshnessAssuredIcon,
  HarvestCutIcon,
  ZeroPesticideLeafIcon,
} from '../components/icons/UtkalIcons';

type BulkPackUnit = '500g' | '1kg';
type DeliveryCadence = 'weekly' | 'twice-weekly';

const BUSINESS_PRESETS = [
  {
    id: 'gym',
    label: 'Gym & Smoothie Bar',
    shortTag: 'High-yield shakes & bowls',
    description:
      'Broccoli, Sunflower, and Wheatgrass for daily post-workout smoothies and macro meal-prep bowls.',
    recommended: {
      broccoli: 2,
      sunflower: 2,
      wheatgrass: 2,
    } as Record<string, number>,
  },
  {
    id: 'cafe',
    label: 'Café & All-Day Kitchen',
    shortTag: 'Toast, salads & plating',
    description:
      'Pea Shoots, Crimson Radish, and Sunflower for sourdough toast, brunch salads, and wraps.',
    recommended: {
      'pea-shoots': 2,
      radish: 2,
      sunflower: 2,
    } as Record<string, number>,
  },
  {
    id: 'restaurant',
    label: 'Indian Restaurant & Hotel',
    shortTag: 'Grills, curries & fine plating',
    description:
      'Indian Mustard, Fenugreek (Methi), and Crimson Radish for bold aromatic finishing on hot plates.',
    recommended: {
      mustard: 2,
      methi: 2,
      radish: 2,
    } as Record<string, number>,
  },
] as const;

const WHATSAPP_B2B_PHONE = '919861000000';

const B2B_FAQS = [
  {
    q: 'How do standing weekly or twice-weekly supply slots work?',
    a: 'Once you place your first bulk order, we reserve dedicated coco-peat grow trays 8–12 days ahead of your chosen dispatch day (Monday 5:00 AM, or split Monday + Thursday). You can adjust varieties or pause a week with 48 hours notice on WhatsApp.',
  },
  {
    q: 'Do you provide GST invoices and consolidated monthly billing for chains?',
    a: 'Yes. Fresh cut micro-greens fall under tax-exempt agricultural produce (0% GST). Every dispatch includes a downloadable batch-dated commercial invoice displaying your business name and optional GSTIN. Multi-outlet chains ordering 10+ kg/week can opt into 15-day consolidated billing.',
  },
  {
    q: 'How do micro-greens survive 40°C+ Indian summer transit?',
    a: 'All greens are harvested dry at 5:00 AM before ambient heat rises, pre-chilled to 3°C, and sealed inside insulated food-grade crates with frozen gel packs. Dry harvesting eliminates surface moisture—the #1 cause of slime and wilting in summer.',
  },
  {
    q: 'What is your replacement SLA if a shipment arrives warm or damaged?',
    a: 'Send a quick photo on WhatsApp within 6 hours of delivery. We immediately credit the affected packs or dispatch a priority replacement on the very next 5:00 AM harvest cut at zero extra cost.',
  },
] as const;

export function GymsKitchensPage() {
  const { products } = useCatalog();
  usePageMeta({
    title: 'Bulk B2B Microgreens Supply for Gyms, Cafés & Kitchens | Utkal Microgreens',
    description:
      'Weekly and twice-weekly commercial microgreens supply from Bhubaneswar, Odisha. ₹499 4-pack tasting kit, volume slabs up to 22% off, and 0% GST invoices.',
    canonicalPath: '/gyms-and-kitchens',
  });
  const { addItem, openDrawer } = useCart();
  const { reviews } = useReviews();
  const { showToast } = useToast();

  const b2bApprovedReviews = useMemo(
    () => reviews.filter((r) => r.approved && r.accountKind === 'business').slice(0, 3),
    [reviews]
  );

  const [selectedPresetId, setSelectedPresetId] = useState<string>('gym');
  const [packUnit, setPackUnit] = useState<BulkPackUnit>('500g');
  const [cadence, setCadence] = useState<DeliveryCadence>('weekly');
  const [quantities, setQuantities] = useState<Record<string, number>>(() => ({
    ...BUSINESS_PRESETS[0].recommended,
  }));
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [quoteForm, setQuoteForm] = useState({
    businessName: '',
    cityPin: '',
    weeklyVolume: '15–25 kg / week',
    phone: '',
  });
  const [quoteSubmitted, setQuoteSubmitted] = useState(false);
  const [quoteSubmitting, setQuoteSubmitting] = useState(false);
  const [quoteError, setQuoteError] = useState('');
  const [quoteRef, setQuoteRef] = useState('');

  const activePreset =
    BUSINESS_PRESETS.find((b) => b.id === selectedPresetId) ?? BUSINESS_PRESETS[0];

  const weightPerPackKg = packUnit === '1kg' ? 1 : 0.5;

  const applyPreset = (presetId: string, scale = 1) => {
    const preset =
      BUSINESS_PRESETS.find((b) => b.id === presetId) ?? BUSINESS_PRESETS[0];
    setSelectedPresetId(preset.id);
    const next: Record<string, number> = {};
    Object.entries(preset.recommended).forEach(([id, count]) => {
      next[id] = count * scale;
    });
    setQuantities(next);
  };

  const updateVarietyQty = (productId: string, delta: number) => {
    setQuantities((prev) => {
      const nextVal = Math.max(0, (prev[productId] ?? 0) + delta);
      if (nextVal === 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: nextVal };
    });
  };

  const selectedItems = useMemo(() => {
    return products
      .map((product) => {
        const packs = quantities[product.id] ?? 0;
        if (packs <= 0) return null;
        const unitPrice = product.prices[packUnit];
        return {
          product,
          packs,
          weightKg: packs * weightPerPackKg,
          unitPrice,
          lineTotal: unitPrice * packs,
        };
      })
      .filter((i): i is NonNullable<typeof i> => i !== null);
  }, [products, quantities, packUnit, weightPerPackKg]);

  const totalKg = useMemo(
    () => selectedItems.reduce((sum, i) => sum + i.weightKg, 0),
    [selectedItems]
  );

  const regularSubtotal = useMemo(
    () => selectedItems.reduce((sum, i) => sum + i.lineTotal, 0),
    [selectedItems]
  );

  const activeTier = getActiveWholesaleTier(totalKg);
  const nextTier = getNextWholesaleTier(totalKg);
  const discountAmount = Math.round((regularSubtotal * activeTier.discountPct) / 100);
  const discountedTotal = regularSubtotal - discountAmount;

  // Progress towards next tier (0-100%)
  const progressPct = nextTier
    ? Math.min(100, Math.round((totalKg / nextTier.minKg) * 100))
    : 100;
  const kgToNextTier = nextTier
    ? Math.max(0, Number((nextTier.minKg - totalKg).toFixed(1)))
    : 0;

  // Live Cost-per-Serving (20 g commercial portion) ROI Math
  const totalServings = Math.round((totalKg * 1000) / 20);
  const costPerServing =
    totalServings > 0 ? Math.round(discountedTotal / totalServings) : 0;
  const estProfitLow = Math.max(0, 80 - costPerServing);
  const estProfitHigh = Math.max(0, 110 - costPerServing);

  const sampleKitProducts = SAMPLE_KIT_IDS.map((id) =>
    products.find((p) => p.id === id)
  ).filter((p): p is NonNullable<typeof p> => Boolean(p));

  const sampleKitRegularTotal = sampleKitProducts.reduce(
    (sum, p) => sum + p.prices['100g'],
    0
  );

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleTierSelect = (tierId: string) => {
    const tier = WHOLESALE_TIERS.find((t) => t.id === tierId);
    if (tier) {
      setPackUnit('500g');
      applyPreset(selectedPresetId, tier.targetMultiplier);
    }
    scrollToSection('bulk-builder');
  };

  const handleAddSampleKit = () => {
    sampleKitProducts.forEach((product) => {
      addItem(product.id, '100g', 1, { offerTag: 'sample-kit' });
    });
    showToast(
      `Commercial 4-Pack Sample Kit (${formatINR(SAMPLE_KIT_PRICE_INR)}) added to your bag`,
      {
        actionLabel: 'View bag',
        onAction: openDrawer,
      }
    );
    openDrawer();
  };

  const handleAddBulkPlan = () => {
    if (selectedItems.length === 0) return;
    selectedItems.forEach((item) => {
      addItem(item.product.id, packUnit, item.packs, {
        cadence,
        offerTag: 'wholesale',
      });
    });
    showToast(
      `B2B ${cadence === 'twice-weekly' ? 'twice-weekly' : 'weekly'} plan (${totalKg} kg · ${formatINR(discountedTotal)}) added to bag`,
      {
        actionLabel: 'View bag',
        onAction: openDrawer,
      }
    );
    openDrawer();
  };

  const whatsappQuoteUrl = useMemo(() => {
    const cadenceLabel =
      cadence === 'twice-weekly'
        ? 'Twice-Weekly (Mon + Thu 5 AM)'
        : 'Weekly (Mon 5 AM)';
    const lines = [
      'Hi Utkal Microgreens B2B Desk,',
      '',
      `I would like a commercial supply quote for *${activePreset.label}*:`,
      `• Delivery Cadence: ${cadenceLabel}`,
      `• Pack Format: ${packUnit === '1kg' ? '1 kg bulk trays' : '500 g kitchen packs'}`,
      `• Total Weekly Weight: ${totalKg} kg (${activeTier.name} Tier${
        activeTier.discountPct > 0 ? ` — ${activeTier.discountPct}% Off` : ''
      })`,
      '',
      '*Selected Varieties:*',
      ...selectedItems.map(
        (item) =>
          `- ${item.product.name}: ${item.packs} × ${packUnit} (${item.weightKg} kg)`
      ),
      '',
      `Estimated Weekly Total: ${formatINR(discountedTotal)} (0% GST Invoice)`,
      'Please share dispatch slot availability for our PIN code.',
    ];
    return `https://wa.me/${WHATSAPP_B2B_PHONE}?text=${encodeURIComponent(
      lines.join('\n')
    )}`;
  }, [
    activePreset.label,
    cadence,
    packUnit,
    totalKg,
    activeTier.name,
    activeTier.discountPct,
    selectedItems,
    discountedTotal,
  ]);

  const handleEnterpriseQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuoteError('');
    if (!quoteForm.businessName.trim() || !quoteForm.phone.trim()) {
      setQuoteError('Please enter your business name and phone number.');
      return;
    }

    if (!supabase) {
      setQuoteError(
        'Our online enquiry service is temporarily unavailable. Please use WhatsApp or try again shortly.'
      );
      return;
    }

    setQuoteSubmitting(true);
    try {
      const refCode = `UG-B2B-${Date.now().toString(36).toUpperCase().slice(-5)}`;
      const { error: dbErr } = await supabase.from('inquiries').insert({
        inquiry_type: 'b2b-chain',
        name: quoteForm.businessName.trim(),
        business_name: quoteForm.businessName.trim(),
        phone: quoteForm.phone.trim(),
        state_name: quoteForm.cityPin.trim() || 'India',
        weekly_volume: quoteForm.weeklyVolume,
        message: `[Ref: ${refCode}] Custom 15+ kg/week chain quote request`,
      });

      if (dbErr) {
        setQuoteError(
          'Could not record your request right now. Your details are still saved below — please retry or message us on WhatsApp.'
        );
        return;
      }

      setQuoteRef(refCode);
      setQuoteSubmitted(true);
      showToast(`Custom farm rate request recorded (${refCode})`);
      posthog.capture('b2b_quote_requested', {
        inquiry_ref: refCode,
        weekly_volume: quoteForm.weeklyVolume,
      });

      // Fire staff notification separately without blocking durable confirmation
      void sendInquiryAlertEmail({
        inquiryType: `B2B 15+ kg/week Chain Quote (${refCode})`,
        name: quoteForm.businessName.trim(),
        businessName: quoteForm.businessName.trim(),
        phone: quoteForm.phone.trim(),
        stateName: quoteForm.cityPin.trim() || 'India',
        weeklyVolume: quoteForm.weeklyVolume,
        message: `[Ref: ${refCode}] Custom 15+ kg/week chain quote request`,
      });
    } catch {
      setQuoteError(
        'Network error while submitting your request. Your form details were kept — please try again.'
      );
    } finally {
      setQuoteSubmitting(false);
    }
  };

  const enterpriseWhatsappUrl = useMemo(() => {
    const msg = [
      'Hi Utkal Microgreens Enterprise B2B Desk,',
      quoteRef ? `Reference: ${quoteRef}` : null,
      `Business: ${quoteForm.businessName || 'Commercial Kitchen / Chain'}`,
      `City & PIN: ${quoteForm.cityPin || 'India'}`,
      `Estimated Weekly Volume: ${quoteForm.weeklyVolume}`,
      `Contact Phone: ${quoteForm.phone || '—'}`,
      'Please share custom 15+ kg/week farm rate sheet & tray reservation terms.',
    ]
      .filter(Boolean)
      .join('\n');
    return `https://wa.me/${WHATSAPP_B2B_PHONE}?text=${encodeURIComponent(msg)}`;
  }, [quoteForm, quoteRef]);

  return (
    <div className="bg-paper">
      {/* 1. HIGH-AUTHORITY B2B HERO (Clean Editorial Lead — Zero Pill Capsule) */}
      <section className="bg-paper border-b border-line">
        <WmContainer className="py-10 sm:py-14 lg:py-16">
          <div className="max-w-3xl">
            <h1 className="text-3xl sm:text-5xl font-bold text-ink leading-[1.08] tracking-tight">
              Reliable weekly micro-greens built for gym margins and kitchen speed.
            </h1>

            <p className="mt-4 text-muted text-base sm:text-lg leading-relaxed max-w-2xl">
              Cut dry at 5:00 AM above the root line, chilled at 2°C–4°C, and packed
              in vented 500 g and 1 kg kitchen units. Zero soil, zero trimming labor,
              and predictable 6–10 day fridge crispness across every weekend rush.
            </p>

            {/* BIG CTA HIERARCHY (Fitts's Law + Von Restorff) */}
            <div className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
              <button
                type="button"
                onClick={() => scrollToSection('bulk-builder')}
                className="min-h-[54px] sm:min-h-[56px] px-7 sm:px-8 rounded-xl bg-terracotta hover:bg-terracotta-hover text-white font-bold text-base inline-flex items-center justify-center gap-2.5 shadow-[0_8px_24px_rgba(184,59,26,0.26)] active:scale-[0.98] transition-all cursor-pointer"
              >
                <span>Build My Weekly Bulk Plan</span>
                <ArrowDown className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('sample-kit')}
                className="min-h-[54px] sm:min-h-[56px] px-6 rounded-xl border-2 border-forest text-forest hover:bg-forest hover:text-white font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
              >
                <PackageCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Order ₹499 Sample Kit</span>
              </button>
            </div>

            {/* Commercial Billing Micro-Proof */}
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted font-medium">
              <span className="inline-flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-forest shrink-0" aria-hidden="true" />
                0% GST batch-dated commercial invoices
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-forest shrink-0" aria-hidden="true" />
                Free chilled delivery on 3+ kg orders
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-forest shrink-0" aria-hidden="true" />
                Instant replacement SLA if transit warms
              </span>
            </div>
          </div>

          {/* 4 HARD OPERATIONAL PROOF TILES */}
          <div className="mt-9 sm:mt-11 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-surface border border-line rounded-xl p-4 flex items-start gap-3.5">
              <HarvestCutIcon className="w-9 h-9 shrink-0" />
              <div>
                <p className="font-bold text-ink text-sm">5:00 AM Dry Cut</p>
                <p className="mt-0.5 text-xs text-muted leading-relaxed">
                  Harvested dry above root line. Store dry, rinse gently right before plating or blending.
                </p>
              </div>
            </div>

            <div className="bg-surface border border-line rounded-xl p-4 flex items-start gap-3.5">
              <ColdChainBoxIcon className="w-9 h-9 shrink-0" />
              <div>
                <p className="font-bold text-ink text-sm">6–10 Day Shelf Life</p>
                <p className="mt-0.5 text-xs text-muted leading-relaxed">
                  2°C–4°C gel-packed transit holds crisp texture through weekend service.
                </p>
              </div>
            </div>

            <div className="bg-surface border border-line rounded-xl p-4 flex items-start gap-3.5">
              <ZeroPesticideLeafIcon className="w-9 h-9 shrink-0" />
              <div>
                <p className="font-bold text-ink text-sm">Up to 22% Bulk Margin</p>
                <p className="mt-0.5 text-xs text-muted leading-relaxed">
                  Automatic wholesale slabs unlock from 3 kg/wk across any mix of varieties.
                </p>
              </div>
            </div>

            <div className="bg-surface border border-line rounded-xl p-4 flex items-start gap-3.5">
              <FreshnessAssuredIcon className="w-9 h-9 shrink-0" />
              <div>
                <p className="font-bold text-ink text-sm">0% GST Invoices</p>
                <p className="mt-0.5 text-xs text-muted leading-relaxed">
                  Clean tax-exempt agricultural billing with optional GSTIN on every invoice.
                </p>
              </div>
            </div>
          </div>
        </WmContainer>
      </section>

      {/* 2. AMAZON BUSINESS–STYLE 4-TIER WHOLESALE DISCOUNT STRIP */}
      <section className="bg-stone/60 border-b border-line">
        <WmContainer className="py-10 sm:py-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-forest inline-flex items-center gap-1.5">
                <BadgePercent className="w-4 h-4 text-haldi" aria-hidden="true" />
                Wholesale Volume Slabs
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-ink">
                More weekly volume, deeper kitchen margin
              </h2>
            </div>
            <p className="text-sm text-muted max-w-md">
              Mix &amp; match any of our 8 micro-green varieties. Your wholesale
              slab applies automatically by total weekly weight.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {WHOLESALE_TIERS.map((tier) => (
              <div
                key={tier.id}
                className={`relative rounded-2xl p-5 flex flex-col justify-between transition-shadow ${
                  tier.popular
                    ? 'bg-surface border-2 border-forest shadow-[0_10px_28px_rgba(27,67,50,0.12)]'
                    : 'bg-surface border border-line hover:border-forest/40'
                }`}
              >
                {tier.popular && (
                  <span className="absolute -top-3 left-5 px-2.5 py-0.5 rounded-md bg-haldi text-white text-[11px] font-bold tracking-wide uppercase">
                    Most Popular B2B Tier
                  </span>
                )}

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-ink">{tier.name}</p>
                    <span
                      className={`px-2 py-0.5 rounded-md text-xs font-bold tabular-nums ${
                        tier.discountPct > 0
                          ? 'bg-haldi-soft text-haldi'
                          : 'bg-stone text-muted'
                      }`}
                    >
                      {tier.discountLabel}
                    </span>
                  </div>

                  <p className="mt-2.5 text-xl font-bold text-ink tabular-nums">
                    {tier.volume}
                  </p>

                  <ul className="mt-4 space-y-2">
                    {tier.perks.map((perk) => (
                      <li
                        key={perk}
                        className="flex items-start gap-2 text-xs text-muted leading-snug"
                      >
                        <Check
                          className="w-3.5 h-3.5 text-forest shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => handleTierSelect(tier.id)}
                  className={`mt-5 w-full min-h-[42px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    tier.popular
                      ? 'bg-forest hover:bg-forest-dark text-white'
                      : 'bg-forest-soft hover:bg-forest hover:text-white text-forest'
                  }`}
                >
                  Build {tier.name} Plan →
                </button>
              </div>
            ))}
          </div>
        </WmContainer>
      </section>

      {/* 3. INTERACTIVE WEEKLY BULK BUILDER + LIVE ROI CALCULATOR (PHASE 2) */}
      <section id="bulk-builder" className="scroll-mt-24 border-b border-line bg-paper">
        <WmContainer className="py-12 sm:py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-forest">
                Interactive Commercial Order Builder
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-ink">
                Build your custom weekly supply plan
              </h2>
              <p className="mt-2 text-muted text-sm sm:text-base leading-relaxed">
                Start from a kitchen profile or customize any of our 8 varieties.
                Your wholesale slab and cost-per-serving ROI update live.
              </p>
            </div>

            <button
              type="button"
              onClick={() => applyPreset(selectedPresetId, 1)}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset to {activePreset.label} preset</span>
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT COLUMN: PRESETS + CUSTOM VARIETY MIX + CADENCE */}
            <div className="lg:col-span-7 space-y-8">
              {/* STEP 1: BUSINESS PROFILE PRESET */}
              <div>
                <p className="text-xs font-bold text-muted uppercase tracking-wider mb-3">
                  1. Quick-start from a business profile
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {BUSINESS_PRESETS.map((b) => {
                    const active = selectedPresetId === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => applyPreset(b.id, 1)}
                        className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                          active
                            ? 'bg-forest text-white border-forest shadow-sm'
                            : 'bg-surface text-ink border-line hover:border-forest/60'
                        }`}
                      >
                        <p className="font-bold text-sm leading-snug">{b.label}</p>
                        <p
                          className={`mt-1 text-xs leading-snug ${
                            active ? 'text-stone/90' : 'text-muted'
                          }`}
                        >
                          {b.shortTag}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* STEP 2: CUSTOMIZE ALL 8 VARIETIES */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <p className="text-xs font-bold text-muted uppercase tracking-wider">
                    2. Customize varieties &amp; weekly packs
                  </p>

                  {/* Pack Unit Switcher: 500g vs 1kg */}
                  <div
                    role="group"
                    aria-label="Bulk pack size"
                    className="inline-flex rounded-lg bg-stone p-1 border border-line"
                  >
                    {(['500g', '1kg'] as const).map((unit) => (
                      <button
                        key={unit}
                        type="button"
                        onClick={() => setPackUnit(unit)}
                        className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                          packUnit === unit
                            ? 'bg-forest text-white shadow-xs'
                            : 'text-muted hover:text-ink'
                        }`}
                      >
                        {unit === '500g' ? '500 g packs' : '1 kg bulk trays'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {products.map((product) => {
                    const qty = quantities[product.id] ?? 0;
                    const active = qty > 0;
                    const unitPrice = product.prices[packUnit];

                    return (
                      <div
                        key={product.id}
                        className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 transition-colors ${
                          active
                            ? 'bg-forest-soft/45 border-forest'
                            : 'bg-surface border-line hover:border-forest/35'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={product.image}
                            alt={product.name}
                            className="w-12 h-12 rounded-lg object-cover shrink-0 bg-stone"
                            loading="lazy"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-sm text-ink truncate">
                              {product.name}
                            </p>
                            <p className="text-[11px] text-muted truncate">
                              {product.flavour}
                            </p>
                            <p className="mt-0.5 text-xs font-semibold text-forest tabular-nums">
                              {formatINR(unitPrice)} / {packUnit}
                            </p>
                          </div>
                        </div>

                        {/* Stepper */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateVarietyQty(product.id, -1)}
                            disabled={qty === 0}
                            aria-label={`Remove one ${packUnit} pack of ${product.name}`}
                            className="w-8 h-8 rounded-lg border border-line bg-surface hover:border-forest disabled:opacity-35 inline-flex items-center justify-center text-ink transition-colors cursor-pointer disabled:cursor-not-allowed"
                          >
                            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>

                          <span className="w-7 text-center text-sm font-bold text-ink tabular-nums">
                            {qty}
                          </span>

                          <button
                            type="button"
                            onClick={() => updateVarietyQty(product.id, 1)}
                            aria-label={`Add one ${packUnit} pack of ${product.name}`}
                            className="w-8 h-8 rounded-lg bg-forest hover:bg-forest-dark text-white inline-flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* STEP 3: DELIVERY CADENCE */}
              <div>
                <p className="text-xs font-bold text-muted uppercase tracking-wider mb-3">
                  3. Preferred chilled delivery cadence
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setCadence('weekly')}
                    className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                      cadence === 'weekly'
                        ? 'bg-forest-soft/60 border-forest text-ink'
                        : 'bg-surface border-line text-ink hover:border-forest/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm inline-flex items-center gap-1.5">
                        <CalendarClock className="w-4 h-4 text-forest" aria-hidden="true" />
                        Weekly Drop (1× / wk)
                      </span>
                      {cadence === 'weekly' && (
                        <Check className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
                      )}
                    </div>
                    <p className="mt-1 text-xs text-muted leading-relaxed">
                      Every Monday 5:00 AM harvest. Best for 6–10 day cold storage.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCadence('twice-weekly')}
                    className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                      cadence === 'twice-weekly'
                        ? 'bg-forest-soft/60 border-forest text-ink'
                        : 'bg-surface border-line text-ink hover:border-forest/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm inline-flex items-center gap-1.5">
                        <CalendarClock className="w-4 h-4 text-forest" aria-hidden="true" />
                        Twice-Weekly Split (2× / wk)
                      </span>
                      {cadence === 'twice-weekly' && (
                        <Check className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
                      )}
                    </div>
                    <p className="mt-1 text-xs text-muted leading-relaxed">
                      Split Monday + Thursday drops for peak weekend crunch.
                    </p>
                  </button>
                </div>
              </div>
            </div>

            {/* RIGHT STICKY SUMMARY + NEXT-TIER PROGRESS + ROI CALCULATOR + CTAs */}
            <WmSurface className="lg:col-span-5 lg:sticky lg:top-24 p-5 sm:p-6">
              {/* Header + Active Tier Pill */}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-xl font-bold text-ink">
                    Your Weekly Supply Summary
                  </h3>
                  <p className="mt-0.5 text-xs text-muted tabular-nums">
                    {totalKg} kg / week ·{' '}
                    {cadence === 'twice-weekly' ? 'Mon + Thu drops' : 'Weekly Mon drop'}
                  </p>
                </div>

                <span
                  className={`px-2.5 py-1 rounded-md text-xs font-bold shrink-0 tabular-nums ${
                    activeTier.discountPct > 0
                      ? 'bg-haldi-soft text-haldi'
                      : 'bg-stone text-muted'
                  }`}
                >
                  {activeTier.name}
                  {activeTier.discountPct > 0 ? ` · ${activeTier.discountPct}% Off` : ''}
                </span>
              </div>

              {/* NEXT-TIER UNLOCK PROGRESS BAR (Amazon Business Gamification) */}
              <div className="mt-4 rounded-xl bg-paper border border-line p-3.5">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                  {nextTier ? (
                    <span className="text-ink">
                      Add{' '}
                      <strong className="text-terracotta tabular-nums">
                        {kgToNextTier} kg
                      </strong>{' '}
                      more to unlock{' '}
                      <strong className="text-forest">
                        {nextTier.discountPct}% {nextTier.name} Discount
                      </strong>
                    </span>
                  ) : (
                    <span className="text-forest inline-flex items-center gap-1.5">
                      <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                      Maximum 22% Enterprise Wholesale Margin unlocked!
                    </span>
                  )}
                  <span className="text-muted tabular-nums shrink-0">
                    {progressPct}%
                  </span>
                </div>

                <div className="mt-2 h-2 rounded-full bg-stone overflow-hidden">
                  <div
                    className="h-full rounded-full bg-forest transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              {/* SELECTED VARIETIES BREAKDOWN */}
              {selectedItems.length > 0 ? (
                <div className="mt-4 divide-y divide-line border-t border-b border-line max-h-48 overflow-y-auto pr-1">
                  {selectedItems.map(({ product, packs, weightKg, lineTotal }) => (
                    <div
                      key={product.id}
                      className="py-2.5 flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-ink truncate">
                          {product.name}
                        </p>
                        <p className="text-xs text-muted tabular-nums">
                          {packs} × {packUnit} ({weightKg} kg)
                        </p>
                      </div>
                      <p className="font-semibold text-ink tabular-nums shrink-0">
                        {formatINR(lineTotal)}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-4 rounded-xl border border-dashed border-line bg-paper p-4 text-center text-xs text-muted">
                  Tap <strong>+</strong> on any variety on the left or choose a
                  business profile preset to calculate your wholesale rate.
                </div>
              )}

              {/* LIVE COST-PER-SERVING (20g) ROI CALCULATOR */}
              <div className="mt-4 rounded-xl bg-haldi-soft/55 border border-haldi/25 p-4">
                <div className="flex items-center gap-1.5 text-xs font-bold text-haldi uppercase tracking-wider">
                  <Calculator className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Menu Margin &amp; Cost-Per-Serving ROI</span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div className="bg-surface/85 rounded-lg p-2.5 border border-haldi/15">
                    <p className="text-[11px] text-muted">20 g Servings / wk</p>
                    <p className="mt-0.5 text-lg font-bold text-ink tabular-nums">
                      {totalServings.toLocaleString('en-IN')}
                    </p>
                  </div>

                  <div className="bg-surface/85 rounded-lg p-2.5 border border-haldi/15">
                    <p className="text-[11px] text-muted">Your Cost / Serving</p>
                    <p className="mt-0.5 text-lg font-bold text-forest tabular-nums">
                      {costPerServing > 0 ? `${formatINR(costPerServing)}` : '—'}
                    </p>
                  </div>
                </div>

                {costPerServing > 0 && (
                  <p className="mt-2.5 text-xs text-ink leading-snug flex items-start gap-1.5">
                    <TrendingUp
                      className="w-3.5 h-3.5 text-haldi shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>
                      At typical ₹80–₹110 smoothie/plate menu add-ons, you net{' '}
                      <strong className="tabular-nums">
                        +{formatINR(estProfitLow)}–{formatINR(estProfitHigh)} gross margin
                      </strong>{' '}
                      per serving.
                    </span>
                  </p>
                )}
              </div>

              {/* TOTALS & WHOLESALE SAVINGS */}
              <div className="mt-4 space-y-1.5 text-sm">
                {discountAmount > 0 && (
                  <>
                    <div className="flex items-center justify-between text-xs text-muted">
                      <span>Standard pack subtotal</span>
                      <span className="line-through tabular-nums">
                        {formatINR(regularSubtotal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs font-bold text-haldi">
                      <span>
                        {activeTier.name} Wholesale Slab ({activeTier.discountPct}% off)
                      </span>
                      <span className="tabular-nums">
                        −{formatINR(discountAmount)}
                      </span>
                    </div>
                  </>
                )}

                <div className="pt-2 border-t border-line flex items-baseline justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-muted">
                      Estimated Weekly Total
                    </p>
                    <p className="text-[11px] text-forest font-medium">
                      {totalKg >= 3
                        ? 'Free chilled delivery unlocked'
                        : 'Add 3+ kg for free chilled delivery'}
                    </p>
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold text-ink tabular-nums">
                    {formatINR(discountedTotal)}
                  </p>
                </div>
              </div>

              {/* COMMANDING BIG PRIMARY CTA + 1-CLICK WHATSAPP QUOTE */}
              <div className="mt-5 space-y-2.5">
                <button
                  type="button"
                  onClick={handleAddBulkPlan}
                  disabled={selectedItems.length === 0}
                  className="w-full min-h-[56px] px-6 rounded-xl bg-terracotta hover:bg-terracotta-hover disabled:opacity-45 text-white font-bold text-base inline-flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(184,59,26,0.26)] active:scale-[0.98] transition-all cursor-pointer disabled:cursor-not-allowed"
                >
                  <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {selectedItems.length > 0
                      ? `Add Weekly Plan to Bag · ${formatINR(discountedTotal)}`
                      : 'Select Varieties to Continue'}
                  </span>
                </button>

                <a
                  href={whatsappQuoteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`w-full min-h-[48px] px-5 rounded-xl bg-forest-soft hover:bg-forest hover:text-white text-forest border border-forest/20 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors ${
                    selectedItems.length === 0 ? 'pointer-events-none opacity-45' : ''
                  }`}
                >
                  <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Send Quote on WhatsApp</span>
                </a>
              </div>

              <p className="mt-3 text-[11px] text-center text-muted">
                0% GST commercial invoice included · Modify or pause weekly slots anytime
              </p>
            </WmSurface>
          </div>
        </WmContainer>
      </section>

      {/* 4. RISK-FREE ₹499 COMMERCIAL SAMPLE KIT (FOOT-IN-THE-DOOR) */}
      <section id="sample-kit" className="scroll-mt-24 bg-paper">
        <WmContainer className="py-12 sm:py-16">
          <div className="rounded-2xl bg-surface border border-line overflow-hidden shadow-[0_6px_24px_rgba(26,31,28,0.05)]">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left: Tasting Flight Details */}
              <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10">
                <p className="text-xs font-bold uppercase tracking-wider text-haldi">
                  Chef &amp; Gym Founder Trial · Zero Commitment
                </p>

                <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-ink leading-tight">
                  Test crunch &amp; 7-day fridge hold before your first weekly PO
                </h2>

                <p className="mt-3 text-sm sm:text-base text-muted leading-relaxed">
                  Order our <strong className="text-ink">4 × 100 g Commercial Tasting Flight</strong> packed
                  in the exact same vented punnets we ship to commercial kitchens.
                  Test stem height on your plates and yield in your smoothies first.
                </p>

                {/* 4 Included Varieties */}
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {sampleKitProducts.map((product) => (
                    <div
                      key={product.id}
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-paper border border-line"
                    >
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-12 h-12 rounded-lg object-cover shrink-0 bg-stone"
                        loading="lazy"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-ink truncate">
                          {product.name}
                        </p>
                        <p className="text-xs text-muted truncate">
                          100 g · {product.flavour}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right: Pricing & 1-Click Add Action */}
              <div className="lg:col-span-5 bg-forest-soft/60 border-t lg:border-t-0 lg:border-l border-line p-6 sm:p-8 lg:p-10 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-forest">
                    Commercial Tasting Flight (400 g total)
                  </p>

                  <div className="mt-3 flex items-baseline gap-2.5">
                    <span className="text-3xl sm:text-4xl font-bold text-ink tabular-nums">
                      ₹499
                    </span>
                    {sampleKitRegularTotal > 499 && (
                      <span className="text-sm text-muted line-through tabular-nums">
                        {formatINR(sampleKitRegularTotal)}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-md bg-haldi-soft text-haldi text-xs font-bold">
                      Trial Pack
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-muted leading-relaxed">
                    Adds 4 × 100 g fresh punnets to your bag. Credited back in
                    full on your first 6+ kg weekly order.
                  </p>

                  <ul className="mt-5 space-y-2.5 text-xs text-ink font-medium">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
                      <span>Shipped chilled at 2°C–4°C with gel ice packs</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
                      <span>Includes printed B2B wholesale rate card inside box</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
                      <span>0% GST commercial invoice generated automatically</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-6">
                  <button
                    type="button"
                    onClick={handleAddSampleKit}
                    className="w-full min-h-[54px] px-6 rounded-xl bg-forest hover:bg-forest-dark text-white font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <PackageCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Add 4-Pack Sample Kit to Bag</span>
                  </button>
                  <p className="mt-2 text-[11px] text-center text-muted">
                    Dispatched next 5:00 AM harvest window · No subscription lock-in
                  </p>
                </div>
              </div>
            </div>
          </div>
        </WmContainer>
      </section>

      {/* 5. OPERATIONAL RELIABILITY SLA GRID (PHASE 3) */}
      <section className="bg-stone/50 border-t border-b border-line">
        <WmContainer className="py-12 sm:py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-forest">
              Commercial Kitchen SLA
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-ink">
              Why gyms and head chefs switch to Utkal Greens
            </h2>
            <p className="mt-2 text-sm sm:text-base text-muted leading-relaxed">
              Built around real kitchen prep bottlenecks—not hobby packs.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-surface border border-line rounded-2xl p-5">
              <HarvestCutIcon className="w-10 h-10" />
              <h3 className="mt-4 font-bold text-base text-ink">
                Zero Washing or Trimming
              </h3>
              <p className="mt-1.5 text-xs text-muted leading-relaxed">
                Grown on clean food-grade coco-peat with RO water and cut dry above
                the root line. Store dry and give a quick cool-water rinse right before plating.
              </p>
            </div>

            <div className="bg-surface border border-line rounded-2xl p-5">
              <ZeroPesticideLeafIcon className="w-10 h-10" />
              <h3 className="mt-4 font-bold text-base text-ink">
                Uniform Stem Height
              </h3>
              <p className="mt-1.5 text-xs text-muted leading-relaxed">
                Harvested at consistent 6–8 cm length so every smoothie scoop and
                plated dish maintains identical visual polish across shifts.
              </p>
            </div>

            <div className="bg-surface border border-line rounded-2xl p-5">
              <ColdChainBoxIcon className="w-10 h-10" />
              <h3 className="mt-4 font-bold text-base text-ink">
                Instant Replacement SLA
              </h3>
              <p className="mt-1.5 text-xs text-muted leading-relaxed">
                2°C–4°C gel-packed crates hold crispness for 6–10 days. If transit
                ever warms a crate, we replace it free on the next 5:00 AM cut.
              </p>
            </div>

            <div className="bg-surface border border-line rounded-2xl p-5">
              <FreshnessAssuredIcon className="w-10 h-10" />
              <h3 className="mt-4 font-bold text-base text-ink">
                0% GST Batch Invoices
              </h3>
              <p className="mt-1.5 text-xs text-muted leading-relaxed">
                Tax-exempt agricultural billing with harvest batch dates and optional
                GSTIN ready for your monthly accounts and food-cost sheets.
              </p>
            </div>
          </div>
        </WmContainer>
      </section>

      {/* 6. VERIFIED B2B REVIEWS (Only rendered when real approved B2B reviews exist) */}
      {b2bApprovedReviews.length > 0 && (
        <section className="bg-paper border-b border-line">
          <WmContainer className="py-12 sm:py-16">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-forest">
                Verified Commercial Buyers
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-ink">
                Feedback from gyms, cafés &amp; kitchens
              </h2>
            </div>

            <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-5">
              {b2bApprovedReviews.map((rev) => (
                <article
                  key={rev.id}
                  className="bg-surface border border-line rounded-2xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <span className="px-2 py-0.5 rounded-md bg-haldi-soft text-haldi text-xs font-bold tabular-nums">
                      {rev.rating}.0 ★ Verified B2B
                    </span>
                    <p className="mt-4 text-sm text-ink leading-relaxed">
                      &ldquo;{rev.comment}&rdquo;
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-line">
                    <p className="font-bold text-sm text-ink">{rev.authorName}</p>
                    {rev.authorCity && (
                      <p className="text-xs text-muted">{rev.authorCity}</p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </WmContainer>
        </section>
      )}

      {/* 7. B2B PROCUREMENT FAQ + CUSTOM 15+ KG/WEEK CHAIN QUOTE FORM */}
      <section id="enterprise-quote" className="scroll-mt-24 bg-paper">
        <WmContainer className="py-12 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Left: Procurement FAQ Accordion */}
            <div className="lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-wider text-forest">
                B2B Procurement FAQ
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-ink">
                Answers for buyers &amp; kitchen managers
              </h2>

              <div className="mt-6 space-y-3">
                {B2B_FAQS.map((item, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div
                      key={item.q}
                      className="rounded-xl bg-surface border border-line overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                        className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-paper/60 transition-colors"
                      >
                        <span className="font-bold text-sm sm:text-base text-ink">
                          {item.q}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-muted shrink-0 transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-forest' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                      {isOpen && (
                        <div className="px-5 pb-4 text-sm text-muted leading-relaxed border-t border-line/60 pt-3">
                          {item.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Custom 15+ kg/week Chain & Hotel Quote Form */}
            <WmSurface className="lg:col-span-5 p-6 sm:p-7">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-forest">
                <Building2 className="w-4 h-4 text-haldi shrink-0" aria-hidden="true" />
                <span>Multi-Outlet Chains &amp; 15+ kg/week</span>
              </div>

              <h3 className="mt-2 text-xl sm:text-2xl font-bold text-ink">
                Need reserved grow trays or custom rates?
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm text-muted leading-relaxed">
                For hotel groups, cloud-kitchen chains, or 15+ kg/week accounts, our
                Bhubaneswar farm desk shares custom tray-contract pricing within 2 hours.
              </p>

              {quoteSubmitted ? (
                <div className="mt-6 rounded-xl bg-forest-soft/70 border border-forest/20 p-5">
                  <div className="flex items-start gap-3">
                    <CheckCircle2
                      className="w-5 h-5 text-forest shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-bold text-sm text-ink">
                        Rate sheet request recorded for {quoteForm.businessName}
                      </p>
                      {quoteRef && (
                        <p className="mt-1 text-xs font-mono font-semibold text-forest">
                          Reference: {quoteRef}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-muted leading-relaxed">
                        Our commercial supply desk will reach out on{' '}
                        <strong className="text-ink">{quoteForm.phone}</strong> within
                        2 business hours (Mon–Sat, 7 AM – 7 PM IST). Need it sooner?
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
                    <a
                      href={enterpriseWhatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 min-h-[44px] px-4 rounded-lg bg-forest hover:bg-forest-dark text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Ping Desk on WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setQuoteSubmitted(false)}
                      className="min-h-[44px] px-4 rounded-lg border border-line bg-surface text-xs font-semibold text-ink hover:border-forest cursor-pointer"
                    >
                      Edit Details
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleEnterpriseQuoteSubmit} className="mt-5 space-y-3.5">
                  <div>
                    <label
                      htmlFor="b2b-business-name"
                      className="block text-xs font-semibold text-ink mb-1"
                    >
                      Business / Kitchen Name *
                    </label>
                    <input
                      id="b2b-business-name"
                      type="text"
                      required
                      placeholder="e.g. GreenPulse Café & Gym"
                      value={quoteForm.businessName}
                      onChange={(e) =>
                        setQuoteForm((prev) => ({
                          ...prev,
                          businessName: e.target.value,
                        }))
                      }
                      className="w-full min-h-[44px] px-3.5 rounded-lg border border-line bg-paper text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:border-forest"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="b2b-city-pin"
                        className="block text-xs font-semibold text-ink mb-1"
                      >
                        City &amp; PIN Code *
                      </label>
                      <input
                        id="b2b-city-pin"
                        type="text"
                        required
                        placeholder="Bhubaneswar 751024"
                        value={quoteForm.cityPin}
                        onChange={(e) =>
                          setQuoteForm((prev) => ({
                            ...prev,
                            cityPin: e.target.value,
                          }))
                        }
                        className="w-full min-h-[44px] px-3.5 rounded-lg border border-line bg-paper text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:border-forest"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="b2b-weekly-volume"
                        className="block text-xs font-semibold text-ink mb-1"
                      >
                        Est. Weekly Volume
                      </label>
                      <select
                        id="b2b-weekly-volume"
                        value={quoteForm.weeklyVolume}
                        onChange={(e) =>
                          setQuoteForm((prev) => ({
                            ...prev,
                            weeklyVolume: e.target.value,
                          }))
                        }
                        className="w-full min-h-[44px] pl-3.5 pr-9 rounded-lg border border-line bg-paper text-sm text-ink appearance-none focus:outline-none focus:border-forest"
                      >
                        <option value="10–15 kg / week">10–15 kg / week</option>
                        <option value="15–25 kg / week">15–25 kg / week</option>
                        <option value="25–50 kg / week">25–50 kg / week</option>
                        <option value="50+ kg / week (Multi-outlet)">
                          50+ kg / week (Multi-outlet)
                        </option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="b2b-phone"
                      className="block text-xs font-semibold text-ink mb-1"
                    >
                      Phone / WhatsApp Number *
                    </label>
                    <input
                      id="b2b-phone"
                      type="tel"
                      required
                      placeholder="+91 98610 XXXXX"
                      value={quoteForm.phone}
                      onChange={(e) =>
                        setQuoteForm((prev) => ({
                          ...prev,
                          phone: e.target.value,
                        }))
                      }
                      className="w-full min-h-[44px] px-3.5 rounded-lg border border-line bg-paper text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:border-forest"
                    />
                  </div>

                  {quoteError && (
                    <p
                      role="alert"
                      className="text-xs font-semibold text-terracotta bg-terracotta-soft border border-terracotta/25 rounded-lg px-3 py-2.5"
                    >
                      {quoteError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={quoteSubmitting}
                    className="w-full min-h-[52px] px-6 rounded-xl bg-forest hover:bg-forest-dark disabled:opacity-60 text-white font-bold text-sm sm:text-base shadow-sm active:scale-[0.98] transition-all cursor-pointer"
                  >
                    {quoteSubmitting
                      ? 'Recording your request…'
                      : 'Request Custom Farm Rate Sheet'}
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
