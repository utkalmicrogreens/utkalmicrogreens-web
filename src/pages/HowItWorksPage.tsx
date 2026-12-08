import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Clock,
  Droplets,
  MapPin,
  Snowflake,
  ThermometerSnowflake,
  X,
} from 'lucide-react';
import { useLocationPin } from '../context/LocationContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { WmContainer, WmSurface } from '../components/ui/WatermelonContainer';
import {
  ColdChainBoxIcon,
  FreshnessAssuredIcon,
  HarvestCutIcon,
  ZeroPesticideLeafIcon,
} from '../components/icons/UtkalIcons';

const GROW_STAGES = [
  {
    step: '01',
    timing: 'Days 1–3 · Dark Germination',
    title: 'Sown on clean coco-peat with RO water',
    detail:
      'Untreated, high-germination seeds are sown densely onto food-grade coco-peat trays and kept weighted in the dark for 72 hours so roots anchor deeply with zero soil.',
    metric: '100% RO mist · Zero soil',
  },
  {
    step: '02',
    timing: 'Days 4–8 · Controlled Light Phase',
    title: 'Indoor racks build crunch & colour',
    detail:
      'Trays move into our 22°C climate-controlled racks in Bhubaneswar. Full-spectrum grow lighting develops crisp stems, bright cotyledon leaves, and peak phytonutrients.',
    metric: '22°C indoor climate',
  },
  {
    step: '03',
    timing: 'Day 9 · 5:00 AM IST Harvest',
    title: 'Cut dry above the root line',
    detail:
      'Before morning heat rises, shoots are harvested completely dry above the coco-peat mat. Zero hydro-washing means zero trapped surface water—the #1 cause of slime.',
    metric: 'Dry-cut · Rinse before serving',
  },
  {
    step: '04',
    timing: 'Same Day · Cold-Chain Dispatch',
    title: 'Vented punnets + 2°C–4°C gel crates',
    detail:
      'Packs are pre-chilled to 3°C, sealed in breathable vented punnets or 500 g/1 kg kitchen trays, and dispatched across India inside insulated gel-packed crates.',
    metric: '6–10 day fridge life',
  },
] as const;

const COMPARISON_ROWS = [
  {
    factor: 'Fridge Shelf Life',
    utkal: '6–10 days crisp hold at 2°C–4°C',
    supermarket: '1–2 days before stems wilt or turn slimy',
  },
  {
    factor: 'Kitchen Prep & Washing',
    utkal: 'Cut dry above root line — plate or blend straight out of punnet',
    supermarket: 'Requires rinsing, spinning, and trimming muddy roots',
  },
  {
    factor: 'Harvest-to-Door Window',
    utkal: 'Cut to order at 5:00 AM; arrives within 24–48 hrs',
    supermarket: '4–7 days sitting in mandis, warehouses, and retail chillers',
  },
  {
    factor: 'Summer Transit Protection',
    utkal: 'Insulated crates + frozen gel packs engineered for 40°C+ heat',
    supermarket: 'Ambient plastic bags that sweat and cook in transit',
  },
  {
    factor: 'Freshness Accountability',
    utkal: 'Harvest batch date on every pack + 6-hour replacement SLA',
    supermarket: 'No harvest date; "no return on perishables" policy',
  },
] as const;

const STORAGE_TIPS = [
  {
    icon: ThermometerSnowflake,
    title: 'Store on the middle fridge shelf (2°C–4°C)',
    body: 'Avoid the back wall freezer coils (which freeze tender leaves) and the warm fridge door. Keep the punnet flat on the main middle shelf.',
  },
  {
    icon: Droplets,
    title: 'Never rinse until the minute you eat or plate',
    body: 'Moisture trapped inside a closed box breaks down tender stems overnight. Because our greens are cut dry on clean coco-peat, keep them dry in storage.',
  },
  {
    icon: Snowflake,
    title: 'Snap the vented lid shut right after scooping',
    body: 'Our breathable punnets regulate humidity automatically. Take out your 20 g serving with clean dry hands or tongs and snap the lid back on immediately.',
  },
] as const;

export function HowItWorksPage() {
  const { pinCode, deliveryInfo, updatePinCode } = useLocationPin();
  usePageMeta({
    title: 'How Our 5:00 AM Dry-Cut Harvest & Cold Chain Works | Utkal Microgreens',
    description:
      'See how Utkal Microgreens grows indoor microgreens in Bhubaneswar, harvests dry at 5:00 AM, and dispatches chilled at 2°C–4°C across India.',
    canonicalPath: '/how-it-works',
  });
  const [pinInput, setPinInput] = useState(pinCode);
  const [pinError, setPinError] = useState('');

  const handlePinCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updatePinCode(pinInput);
    if (!res.ok) {
      setPinError(res.message);
    } else {
      setPinError('');
    }
  };

  return (
    <div className="bg-paper">
      {/* 1. EDITORIAL HERO + LIVE PIN DELIVERY WINDOW CHECKER */}
      <section className="bg-paper border-b border-line">
        <WmContainer className="py-10 sm:py-14 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <div className="lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-wider text-forest">
                Bhubaneswar Indoor Farm → Pan-India Cold Chain
              </p>
              <h1 className="mt-2 text-3xl sm:text-5xl font-bold text-ink leading-[1.08] tracking-tight">
                Cut dry at 5:00 AM. At your door chilled at 2°C–4°C.
              </h1>
              <p className="mt-4 text-muted text-base sm:text-lg leading-relaxed max-w-2xl">
                Most greens lose half their crunch sitting in cold storage for days.
                We sow coco-peat trays against live demand for both{' '}
                <strong className="text-ink">home kitchens (100 g punnets)</strong>{' '}
                and <strong className="text-ink">gyms &amp; commercial kitchens (500 g / 1 kg trays)</strong>,
                cutting hours before dispatch.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs font-semibold text-ink">
                <span className="inline-flex items-center gap-2">
                  <HarvestCutIcon className="w-6 h-6 shrink-0" />
                  5–12 day grow cycle
                </span>
                <span className="inline-flex items-center gap-2">
                  <ColdChainBoxIcon className="w-6 h-6 shrink-0" />
                  2°C–4°C gel-packed transit
                </span>
                <span className="inline-flex items-center gap-2">
                  <ZeroPesticideLeafIcon className="w-6 h-6 shrink-0" />
                  Zero synthetic pesticides
                </span>
              </div>
            </div>

            {/* Live PIN Cold-Chain ETA Checker */}
            <WmSurface className="lg:col-span-5 p-5 sm:p-6">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-forest">
                <MapPin className="w-4 h-4 text-terracotta shrink-0" aria-hidden="true" />
                <span>Check Your Cold-Chain Dispatch Window</span>
              </div>
              <p className="mt-1.5 text-xs sm:text-sm text-muted leading-relaxed">
                Enter your 6-digit Indian PIN code to see your exact delivery ETA
                from our Bhubaneswar grow facility.
              </p>

              <form onSubmit={handlePinCheck} className="mt-4 flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                    if (pinError) setPinError('');
                  }}
                  placeholder="e.g. 751024 or 560001"
                  aria-label="Enter 6-digit Indian PIN code"
                  className="flex-1 min-w-0 min-h-[46px] px-3.5 rounded-lg border border-line bg-paper text-sm text-ink placeholder:text-muted/70 tabular-nums focus:outline-none focus:border-forest"
                />
                <button
                  type="submit"
                  className="min-h-[46px] px-4 sm:px-5 rounded-lg bg-forest hover:bg-forest-dark text-white font-bold text-sm transition-colors cursor-pointer shrink-0"
                >
                  Check ETA
                </button>
              </form>

              {pinError && (
                <p className="mt-2.5 text-xs font-medium text-terracotta">
                  {pinError}
                </p>
              )}

              {deliveryInfo && !pinError && (
                <div className="mt-4 rounded-xl bg-forest-soft/65 border border-forest/20 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-forest uppercase tracking-wider">
                      {deliveryInfo.regionLabel} · PIN {deliveryInfo.pinCode}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-haldi-soft text-haldi text-xs font-bold tabular-nums">
                      {deliveryInfo.etaShort}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-ink leading-relaxed">
                    {deliveryInfo.message}
                  </p>
                </div>
              )}

              {!deliveryInfo && !pinError && (
                <div className="mt-4 pt-3.5 border-t border-line flex items-center gap-2 text-xs text-muted">
                  <Clock className="w-3.5 h-3.5 text-forest shrink-0" aria-hidden="true" />
                  <span>
                    Odisha: Next-day 7 AM · Metros: 24–36 hrs · Pan-India: 36–48 hrs
                  </span>
                </div>
              )}
            </WmSurface>
          </div>
        </WmContainer>
      </section>

      {/* 2. 4-STAGE TIME-STAMPED GROW & COLD-CHAIN TIMELINE */}
      <section className="bg-stone/50 border-b border-line">
        <WmContainer className="py-12 sm:py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-forest">
              Farm-to-Door Process
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-ink">
              What happens between your order and your fridge
            </h2>
            <p className="mt-2 text-sm sm:text-base text-muted leading-relaxed">
              Every tray follows a strict 4-stage indoor protocol—no open-field
              dust, no pesticide runoff, and no warehouse sitting time.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {GROW_STAGES.map((stage) => (
              <article
                key={stage.step}
                className="bg-surface border border-line rounded-2xl p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-forest tabular-nums">
                      {stage.timing}
                    </span>
                    <span className="text-xs font-bold text-muted/70 tabular-nums">
                      {stage.step}
                    </span>
                  </div>

                  <h3 className="mt-3 text-lg font-bold text-ink leading-snug">
                    {stage.title}
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-muted leading-relaxed">
                    {stage.detail}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-line">
                  <span className="text-xs font-bold text-haldi">
                    {stage.metric}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </WmContainer>
      </section>

      {/* 3. DRY-CUT VS. SUPERMARKET WET-WASHED COMPARISON */}
      <section className="bg-paper border-b border-line">
        <WmContainer className="py-12 sm:py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-forest">
              Why Dry-Cut Matters
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-ink">
              Why our micro-greens stay crisp 3× longer than retail packs
            </h2>
            <p className="mt-2 text-sm sm:text-base text-muted leading-relaxed">
              Water trapped on delicate cotyledon leaves causes rot inside 48
              hours. Cutting dry on clean coco-peat changes shelf life completely.
            </p>
          </div>

          <div className="mt-8 rounded-2xl border border-line bg-surface overflow-hidden">
            {/* Desktop Header */}
            <div className="hidden md:grid md:grid-cols-12 bg-stone/70 border-b border-line px-6 py-3.5 text-xs font-bold uppercase tracking-wider">
              <div className="col-span-3 text-muted">Factor</div>
              <div className="col-span-5 text-forest">Utkal Greens Dry-Cut Cold Chain</div>
              <div className="col-span-4 text-muted">Wet-Washed Retail / Mandi Greens</div>
            </div>

            <div className="divide-y divide-line">
              {COMPARISON_ROWS.map((row) => (
                <div
                  key={row.factor}
                  className="p-5 md:px-6 md:py-4 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 items-start"
                >
                  <div className="md:col-span-3 font-bold text-sm text-ink">
                    {row.factor}
                  </div>

                  <div className="md:col-span-5 flex items-start gap-2 text-sm text-ink">
                    <Check
                      className="w-4 h-4 text-forest shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{row.utkal}</span>
                  </div>

                  <div className="md:col-span-4 flex items-start gap-2 text-sm text-muted">
                    <X
                      className="w-4 h-4 text-terracotta/75 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{row.supermarket}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </WmContainer>
      </section>

      {/* 4. 3-POINT KITCHEN STORAGE GUIDE */}
      <section className="bg-stone/40 border-b border-line">
        <WmContainer className="py-12 sm:py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-forest">
                Kitchen Care Guide
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-ink">
                How to get a full 8–10 days of crunch in your fridge
              </h2>
            </div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-forest">
              <FreshnessAssuredIcon className="w-6 h-6 shrink-0" />
              <span>6-hour replacement SLA on every dispatch</span>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-5">
            {STORAGE_TIPS.map((tip) => {
              const Icon = tip.icon;
              return (
                <div
                  key={tip.title}
                  className="bg-surface border border-line rounded-2xl p-6"
                >
                  <div className="w-10 h-10 rounded-xl bg-forest-soft text-forest inline-flex items-center justify-center">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-bold text-base text-ink leading-snug">
                    {tip.title}
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-muted leading-relaxed">
                    {tip.body}
                  </p>
                </div>
              );
            })}
          </div>
        </WmContainer>
      </section>

      {/* 5. DUAL BUYER PATH CTA (HOME + COMMERCIAL B2B) */}
      <section className="bg-paper">
        <WmContainer className="py-12 sm:py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Solo / Home Path */}
            <WmSurface className="p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-forest">
                  For Home Kitchens &amp; Daily Smoothies
                </p>
                <h2 className="mt-2 text-2xl font-bold text-ink">
                  Start with 100 g fresh-cut punnets
                </h2>
                <p className="mt-2 text-sm text-muted leading-relaxed">
                  Order single punnets or subscribe to weekly auto-harvest for
                  10% off. Free chilled delivery across India on orders ₹999+.
                </p>
              </div>
              <div className="mt-6">
                <Link
                  to="/shop"
                  className="w-full sm:w-auto min-h-[52px] px-7 rounded-xl bg-terracotta hover:bg-terracotta-hover text-white font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(184,59,26,0.22)] transition-all"
                >
                  <span>Shop Fresh Varieties</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </WmSurface>

            {/* Commercial B2B Path */}
            <div className="rounded-2xl bg-forest text-white p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-haldi-soft">
                  For Gyms, Cafés &amp; Commercial Kitchens
                </p>
                <h2 className="mt-2 text-2xl font-bold text-white">
                  Unlock up to 22% wholesale margin
                </h2>
                <p className="mt-2 text-sm text-forest-soft/90 leading-relaxed">
                  Order a ₹499 4-pack chef tasting kit first, or build a custom
                  weekly 500 g / 1 kg supply plan with 0% GST commercial invoices.
                </p>
              </div>
              <div className="mt-6">
                <Link
                  to="/gyms-and-kitchens"
                  className="w-full sm:w-auto min-h-[52px] px-7 rounded-xl bg-white hover:bg-paper text-forest font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Build Weekly B2B Plan</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </WmContainer>
      </section>
    </div>
  );
}
