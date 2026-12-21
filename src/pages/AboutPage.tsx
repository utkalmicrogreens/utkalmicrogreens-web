import { Link } from 'react-router-dom';
import { ArrowRight, Check, MapPin, MessageCircle, X } from '../components/icons/FarmIcons';
import { usePageMeta } from '../hooks/usePageMeta';
import { WmContainer, WmSurface } from '../components/ui/WatermelonContainer';
import {
  ColdChainBoxIcon,
  FreshnessAssuredIcon,
  HarvestCutIcon,
  UtkalHeritageStamp,
  ZeroPesticideLeafIcon,
} from '../components/icons/UtkalIcons';

const FARM_SPECS = [
  {
    icon: HarvestCutIcon,
    value: '5:00 AM IST',
    label: 'Daily dry-cut harvest window',
  },
  {
    icon: ZeroPesticideLeafIcon,
    value: '100% RO Water',
    label: 'Zero soil, zero synthetic pesticides',
  },
  {
    icon: ColdChainBoxIcon,
    value: '2°C – 4°C',
    label: 'Pre-chilled gel-packed transit',
  },
  {
    icon: FreshnessAssuredIcon,
    value: '6–10 Days',
    label: 'Crisp fridge hold after delivery',
  },
] as const;

const ALWAYS_DO = [
  'Harvest completely dry above the coco-peat root line so shoots stay crisp in transit—just give them a gentle cool-water rinse before serving.',
  'Print the exact harvest batch date on every 100 g home punnet and 500 g / 1 kg commercial pack.',
  'Pre-chill every tray to 3°C before sealing inside insulated, gel-packed cold-chain crates.',
  'Stand behind every dispatch with a 6-hour photo replacement SLA and clean 0% GST invoices.',
] as const;

const NEVER_DO = [
  'Never hydro-wash or soak micro-greens before packing—trapped water turns tender stems slimy in 24 hours.',
  'Never keep week-old stock sitting in cold storage waiting for orders; trays are sown against live demand.',
  'Never use chemical fungicides, synthetic growth boosters, or dusty open-field soil beds.',
  'Never hide behind "no returns on perishables" excuses if summer heat ever warms a shipment.',
] as const;

const TEAM_MEMBERS = [
  {
    id: 'founder',
    role: 'Founder',
    name: 'Soumyajeet Chakra',
    focus: 'Indoor Grow Ops & Cold-Chain Architecture',
    bio: 'Leads our 5:00 AM dry-cut harvest protocol, climate-controlled indoor racks in Bhubaneswar, and Pan-India chilled dispatch standards.',
    image: '/images/team/marketing-executive.jpg',
    badgeClass: 'bg-forest text-white',
  },
  {
    id: 'cofounder',
    role: 'Co-Founder',
    name: 'Srijew Namabrahma Das',
    focus: 'Quality Standards & Commercial Partnerships',
    bio: 'Oversees seed hygiene, zero-pesticide coco-peat nutrition checks, and standing weekly supply relationships with gyms and kitchens.',
    image: '/images/team/founder.jpg',
    badgeClass: 'bg-forest-soft text-forest',
  },
  {
    id: 'marketing',
    role: 'Marketing Executive',
    name: 'Salin Swain',
    focus: 'Brand Growth, Cafés & Community',
    bio: 'Connects Utkal Microgreens with specialty cafés, fitness studios, and daily home smoothie drinkers across Odisha and India.',
    image: '/images/team/cofounder.jpg',
    badgeClass: 'bg-haldi-soft text-haldi',
  },
] as const;

export function AboutPage() {
  usePageMeta({
    title: 'About Our Bhubaneswar Indoor Microgreens Farm | Utkal Microgreens',
    description:
      'Meet the Bhubaneswar team behind Utkal Microgreens. Indoor coco-peat trays, RO water, 5:00 AM dry-cut harvests, and 2°C–4°C chilled dispatch.',
    canonicalPath: '/about',
  });
  return (
    <div className="bg-paper">
      {/* 1. EDITORIAL ORIGIN HERO + REAL FARM FACILITY VISUAL */}
      <section className="bg-paper border-b border-line">
        <WmContainer className="py-10 sm:py-14 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-wider text-forest inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-terracotta shrink-0" aria-hidden="true" />
                <span>Bhubaneswar, Odisha · Indoor Grow Facility</span>
              </p>

              <h1 className="mt-2.5 text-3xl sm:text-5xl font-bold text-ink leading-[1.08] tracking-tight">
                Grown indoors in Bhubaneswar. Built for Indian kitchens that refuse wilted greens.
              </h1>

              <div className="mt-5 space-y-4 text-base text-muted leading-relaxed max-w-2xl">
                <p className="text-ink font-medium">
                  Utkal Microgreens started with a simple frustration: raw microgreens
                  are eaten uncooked, yet almost every pack sold in India arrived
                  warm, wet-washed, muddy at the roots, or days past harvest.
                </p>
                <p>
                  We built a climate-controlled indoor grow room in Bhubaneswar
                  focused on discipline over hype—untreated seeds, food-grade
                  coco-peat trays, RO-purified misting, and a strict 5:00 AM dry
                  harvest cut.
                </p>
                <p>
                  Today, the exact same 5:00 AM harvest serves{' '}
                  <strong className="text-ink">daily home smoothie drinkers</strong>{' '}
                  in 100 g vented punnets and{' '}
                  <strong className="text-ink">
                    commercial gyms, specialty cafés, and restaurants
                  </strong>{' '}
                  in 500 g and 1 kg standing trays across India.
                </p>
              </div>
            </div>

            {/* Right: Framed Farm Rack Visual + Heritage Stamp */}
            <div className="lg:col-span-5">
              <div className="relative rounded-2xl overflow-hidden border border-line bg-stone shadow-[0_10px_28px_rgba(26,31,28,0.08)]">
                <img
                  src="/images/wheatgrass.webp"
                  alt="Utkal Greens indoor climate-controlled vertical micro-green grow racks in Bhubaneswar"
                  className="w-full h-72 sm:h-80 object-cover"
                />
                <div className="absolute bottom-3 left-3 right-3 rounded-xl bg-paper/95 backdrop-blur-xs border border-line px-4 py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-ink">
                      Patia Indoor Grow Facility
                    </p>
                    <p className="text-[11px] text-muted">
                      22°C controlled racks · Bhubaneswar, Odisha
                    </p>
                  </div>
                  <UtkalHeritageStamp className="w-12 h-12 shrink-0" />
                </div>
              </div>
            </div>
          </div>

          {/* 4 HARD FARM SPECIFICATIONS */}
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {FARM_SPECS.map((spec) => {
              const Icon = spec.icon;
              return (
                <div
                  key={spec.label}
                  className="bg-surface border border-line rounded-xl p-4 flex items-start gap-3.5"
                >
                  <Icon className="w-9 h-9 shrink-0" />
                  <div>
                    <p className="font-bold text-ink text-base tabular-nums">
                      {spec.value}
                    </p>
                    <p className="mt-0.5 text-xs text-muted leading-snug">
                      {spec.label}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </WmContainer>
      </section>

      {/* 1B. MEET THE TEAM (CLEAN AMAZON-INSPIRED STATIC 3-COLUMN GRID) */}
      <section className="bg-paper border-b border-line">
        <WmContainer className="py-12 sm:py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-forest">
                The People Behind the 5:00 AM Harvest
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-ink">
                Meet the Utkal Greens team
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-muted max-w-md">
              A hands-on Bhubaneswar team obsessed with clean growing media,
              crisp stems, and on-time chilled delivery.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {TEAM_MEMBERS.map((member) => (
              <article
                key={member.id}
                className="group rounded-2xl bg-surface border border-line overflow-hidden shadow-[0_2px_10px_rgba(26,31,28,0.04)] hover:border-forest/45 hover:shadow-[0_14px_32px_rgba(26,31,28,0.08)] transition-all duration-300 flex flex-col"
              >
                <div className="relative aspect-[4/5] bg-stone overflow-hidden">
                  <img
                    src={member.image}
                    alt={`${member.name} — ${member.role} at Utkal Greens`}
                    className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    loading="lazy"
                  />
                  <span
                    className={`absolute top-3.5 left-3.5 px-2.5 py-1 rounded-lg text-[11px] font-bold tracking-wide shadow-xs ${member.badgeClass}`}
                  >
                    {member.role}
                  </span>
                </div>

                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-ink leading-snug">
                      {member.name}
                    </h3>
                    <p className="mt-0.5 text-xs font-semibold text-forest">
                      {member.focus}
                    </p>
                    <p className="mt-3 text-xs sm:text-sm text-muted leading-relaxed">
                      {member.bio}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </WmContainer>
      </section>

      {/* 2. "WHAT WE DO VS. WHAT WE NEVER DO" HONESTY TABLE */}
      <section className="bg-stone/50 border-b border-line">
        <WmContainer className="py-12 sm:py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-forest">
              Our Non-Negotiable Standards
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-ink">
              What we always do — and what we refuse to do
            </h2>
            <p className="mt-2 text-sm sm:text-base text-muted leading-relaxed">
              Because micro-greens are eaten raw in smoothies and garnishes,
              clean growing habits matter far more than flashy packaging.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* ALWAYS DO */}
            <div className="rounded-2xl bg-surface border-2 border-forest/25 p-6 sm:p-8">
              <p className="text-xs font-bold uppercase tracking-wider text-forest">
                What We Always Do
              </p>
              <h3 className="mt-1 text-xl font-bold text-ink">
                Built for 8–10 days of crisp hold
              </h3>

              <ul className="mt-5 space-y-3.5">
                {ALWAYS_DO.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-3 text-sm text-ink leading-relaxed"
                  >
                    <span className="w-5 h-5 rounded-md bg-forest-soft text-forest inline-flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* NEVER DO */}
            <div className="rounded-2xl bg-surface border border-line p-6 sm:p-8">
              <p className="text-xs font-bold uppercase tracking-wider text-terracotta">
                What We Never Do
              </p>
              <h3 className="mt-1 text-xl font-bold text-ink">
                No shortcuts that ruin shelf life
              </h3>

              <ul className="mt-5 space-y-3.5">
                {NEVER_DO.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-3 text-sm text-muted leading-relaxed"
                  >
                    <span className="w-5 h-5 rounded-md bg-stone text-terracotta inline-flex items-center justify-center shrink-0 mt-0.5">
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </WmContainer>
      </section>

      {/* 3. WHO WE GROW FOR (SOLO HOME + COMMERCIAL B2B) */}
      <section className="bg-paper border-b border-line">
        <WmContainer className="py-12 sm:py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-forest">
              One Harvest, Two Ways to Order
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-ink">
              Same 5:00 AM quality for home fridges &amp; commercial kitchens
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5">
            <WmSurface className="p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-haldi">
                  Home &amp; Solo Shoppers · 100 g Punnets
                </p>
                <h3 className="mt-2 text-2xl font-bold text-ink">
                  Daily nutrition without wasted boxes
                </h3>
                <p className="mt-2.5 text-sm text-muted leading-relaxed">
                  Pick from 8 varieties—from peppery Crimson Radish to mild
                  Sunflower and Broccoli shoots. Order single punnets or set up
                  weekly auto-harvest for 10% off, with free chilled delivery above ₹999.
                </p>
              </div>
              <div className="mt-6">
                <Link
                  to="/shop"
                  className="w-full sm:w-auto min-h-[52px] px-7 rounded-xl bg-terracotta hover:bg-terracotta-hover text-white font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(184,59,26,0.22)] transition-all"
                >
                  <span>Shop Micro-Greens</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </WmSurface>

            <div className="rounded-2xl bg-forest text-white p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-haldi-soft">
                  Gyms, Cafés &amp; Restaurants · 500 g &amp; 1 kg Trays
                </p>
                <h3 className="mt-2 text-2xl font-bold text-white">
                  Predictable supply built for menu margins
                </h3>
                <p className="mt-2.5 text-sm text-forest-soft/90 leading-relaxed">
                  Start with a ₹499 4-pack chef tasting flight or build a custom
                  weekly bulk plan unlocking up to 22% wholesale savings, priority
                  5:00 AM slots, and 0% GST commercial invoices.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/gyms-and-kitchens"
                  className="w-full sm:w-auto min-h-[52px] px-6 rounded-xl bg-white hover:bg-paper text-forest font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Explore B2B Bulk Plans</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/contact"
                  className="w-full sm:w-auto min-h-[52px] px-5 rounded-xl border border-white/30 hover:bg-white/10 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Talk to Our Farm Desk</span>
                </Link>
              </div>
            </div>
          </div>
        </WmContainer>
      </section>
    </div>
  );
}
