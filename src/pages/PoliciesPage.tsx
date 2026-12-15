import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Lock,
  ShieldCheck,
  ThermometerSnowflake,
  Truck,
  Wallet,
} from 'lucide-react';
import { BRAND_PROMISES } from '../data/policies';
import { FREE_DELIVERY_THRESHOLD_INR, STANDARD_DELIVERY_FEE_INR } from '../lib/pricing';
import { CHECKOUT_PAYMENT_MODEL } from '../lib/orderLifecycle';
import { formatINR } from '../data/products';
import { usePageMeta } from '../hooks/usePageMeta';
import { WmContainer, WmSurface } from '../components/ui/WatermelonContainer';

export function PoliciesPage() {
  usePageMeta({
    title: 'Shipping, 6-Hour Replacement, Privacy & Purchase Terms | Utkal Microgreens',
    description:
      'Read Utkal Microgreens cold-chain shipping terms, 6-hour freshness replacement policy, FSSAI preparation guidance, privacy policy, and purchase terms.',
    canonicalPath: '/policies',
  });
  return (
    <div className="bg-paper">
      <section className="border-b border-line bg-paper py-10 sm:py-14">
        <WmContainer className="max-w-4xl">
          <p className="text-xs font-bold uppercase tracking-wider text-forest">
            {BRAND_PROMISES.brandName} · Customer Policies
          </p>
          <h1 className="mt-2 text-3xl sm:text-5xl font-bold text-ink tracking-tight leading-[1.08]">
            Shipping, 6-Hour Replacement, Privacy &amp; Purchase Terms
          </h1>
          <p className="mt-4 text-base text-muted leading-relaxed">
            One clear set of promises applied across our Bhubaneswar farm,
            product pages, harvest bag, and commercial supply desk.
          </p>

          <nav
            aria-label="Policy sections"
            className="mt-6 flex flex-wrap gap-2"
          >
            {[
              { href: '#shipping', label: 'Shipping & Cold-Chain' },
              { href: '#payment', label: 'Payment on Delivery' },
              { href: '#replacement', label: '6-Hour Replacement Policy' },
              { href: '#preparation', label: 'Preparation & Food Safety' },
              { href: '#privacy', label: 'Privacy Policy' },
              { href: '#terms', label: 'Purchase Terms' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="px-3.5 py-2 rounded-full bg-surface border border-line hover:border-forest text-xs font-semibold text-ink hover:text-forest transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </WmContainer>
      </section>

      <WmContainer className="max-w-4xl py-10 sm:py-14 space-y-8">
        {/* 1. Shipping & Cold-Chain */}
        <section id="shipping" className="scroll-mt-24">
          <WmSurface className="p-6 sm:p-8">
            <div className="flex items-center gap-2.5 text-forest">
              <Truck className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h2 className="text-xl sm:text-2xl font-bold text-ink">
                Shipping &amp; Cold-Chain Dispatch
              </h2>
            </div>
            <div className="mt-4 space-y-3 text-sm text-muted leading-relaxed">
              <p>
                All microgreens are harvested to order at 5:00 AM IST in our{' '}
                <strong className="text-ink">{BRAND_PROMISES.facilityAddress}</strong>,
                pre-chilled to 2°C–4°C, and packed in insulated liners with gel packs.
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong className="text-ink">Delivery fee:</strong> Free chilled
                  delivery on orders of {formatINR(FREE_DELIVERY_THRESHOLD_INR)} or
                  above; standard chilled shipping estimate is{' '}
                  {formatINR(STANDARD_DELIVERY_FEE_INR)} below that threshold.
                </li>
                <li>
                  <strong className="text-ink">PIN estimates:</strong> Timings
                  shown in the PIN checker are estimates based on regional lanes
                  (Odisha next-day morning, major metros 24–36 hrs, other serviceable
                  Indian PINs 36–48 hrs). Final courier availability and dispatch
                  cut-off are confirmed at checkout or via our farm desk.
                </li>
                <li>
                  <strong className="text-ink">Staffed support hours:</strong>{' '}
                  {BRAND_PROMISES.supportHours}. {BRAND_PROMISES.responseSla}.
                </li>
              </ul>
            </div>
          </WmSurface>
        </section>

        {/* 2. Payment & Order Confirmation */}
        <section id="payment" className="scroll-mt-24">
          <WmSurface className="p-6 sm:p-8">
            <div className="flex items-center gap-2.5 text-forest">
              <Wallet className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h2 className="text-xl sm:text-2xl font-bold text-ink">
                Payment &amp; Order Confirmation
              </h2>
            </div>
            <div className="mt-4 space-y-3 text-sm text-muted leading-relaxed">
              <p>
                <strong className="text-ink">
                  {CHECKOUT_PAYMENT_MODEL.label}.
                </strong>{' '}
                {CHECKOUT_PAYMENT_MODEL.summary}{' '}
                {CHECKOUT_PAYMENT_MODEL.detail}
              </p>
              <p>
                Checkout creates an order request, not a paid transaction. Our
                farm desk confirms stock and your delivery window before the
                5:00 AM harvest cut. If an order cannot be fulfilled, we tell you
                before anything is cut and nothing is payable.
              </p>
              <p>
                The amount shown at checkout is the amount due on delivery. It
                includes any automatic offer savings, promo discount, and the
                chilled delivery fee, with 0% GST on fresh agricultural produce.
              </p>
            </div>
          </WmSurface>
        </section>

        {/* 3. 6-Hour Replacement Policy */}
        <section id="replacement" className="scroll-mt-24">
          <WmSurface className="p-6 sm:p-8">
            <div className="flex items-center gap-2.5 text-forest">
              <ShieldCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h2 className="text-xl sm:text-2xl font-bold text-ink">
                6-Hour Freshness Replacement Policy
              </h2>
            </div>
            <div className="mt-4 space-y-3 text-sm text-muted leading-relaxed">
              <p>
                <strong className="text-ink">Claim window:</strong> Within{' '}
                {BRAND_PROMISES.replacementWindowHours} hours of delivery.
              </p>
              <p>
                <strong className="text-ink">Evidence &amp; channel:</strong>{' '}
                {BRAND_PROMISES.replacementSummary} Reach us on WhatsApp at{' '}
                <a
                  href={`https://wa.me/${BRAND_PROMISES.whatsappDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-forest font-semibold hover:underline"
                >
                  {BRAND_PROMISES.supportPhoneDisplay}
                </a>{' '}
                or email{' '}
                <a
                  href={`mailto:${BRAND_PROMISES.ordersEmail}`}
                  className="text-forest font-semibold hover:underline"
                >
                  {BRAND_PROMISES.ordersEmail}
                </a>{' '}
                with your Order ID and a clear photo of the affected pack.
              </p>
              <p>
                <strong className="text-ink">Remedy:</strong> Choice of priority
                replacement on the next 5:00 AM harvest cut or full credit/refund
                for the affected pack(s).
              </p>
            </div>
          </WmSurface>
        </section>

        {/* 4. Preparation & Food Safety */}
        <section id="preparation" className="scroll-mt-24">
          <WmSurface className="p-6 sm:p-8">
            <div className="flex items-center gap-2.5 text-forest">
              <ThermometerSnowflake className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h2 className="text-xl sm:text-2xl font-bold text-ink">
                Storage &amp; Preparation Guidance
              </h2>
            </div>
            <div className="mt-4 space-y-3 text-sm text-muted leading-relaxed">
              <p>{BRAND_PROMISES.preparationGuidance}</p>
              <p>
                Keep unopened punnets refrigerated at 2°C–4°C and dry until just
                before use so leaves retain crispness for 6–10 days.
              </p>
            </div>
          </WmSurface>
        </section>

        {/* 5. Privacy Policy */}
        <section id="privacy" className="scroll-mt-24">
          <WmSurface className="p-6 sm:p-8">
            <div className="flex items-center gap-2.5 text-forest">
              <Lock className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h2 className="text-xl sm:text-2xl font-bold text-ink">
                Privacy Policy
              </h2>
            </div>
            <div className="mt-4 space-y-3 text-sm text-muted leading-relaxed">
              <p>
                We collect only the contact details, delivery address, PIN code,
                and optional GSTIN needed to harvest, pack, invoice, and deliver
                your orders or respond to your enquiries.
              </p>
              <p>
                We never sell or rent customer emails or phone numbers to third
                parties. Harvest dispatch alert subscribers may opt out at any
                time by emailing{' '}
                <a
                  href={`mailto:${BRAND_PROMISES.supportEmail}`}
                  className="text-forest font-semibold hover:underline"
                >
                  {BRAND_PROMISES.supportEmail}
                </a>
                .
              </p>
            </div>
          </WmSurface>
        </section>

        {/* 6. Purchase Terms */}
        <section id="terms" className="scroll-mt-24">
          <WmSurface className="p-6 sm:p-8">
            <div className="flex items-center gap-2.5 text-forest">
              <Clock className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h2 className="text-xl sm:text-2xl font-bold text-ink">
                Purchase &amp; Cancellation Terms
              </h2>
            </div>
            <div className="mt-4 space-y-3 text-sm text-muted leading-relaxed">
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong className="text-ink">Pricing &amp; offers:</strong>{' '}
                  Commercial Tasting Kit (₹499 for 4 × 100 g), weekly auto-harvest
                  subscriptions (-10%), and B2B volume slabs (3 kg -10%, 6 kg -16%,
                  10+ kg -22%) are calculated automatically in your harvest bag
                  before checkout.
                </li>
                <li>
                  <strong className="text-ink">Tax treatment:</strong> Fresh cut
                  microgreens are supplied as agricultural produce ({BRAND_PROMISES.taxNote}).
                </li>
                <li>
                  <strong className="text-ink">Order lifecycle:</strong> Orders
                  move through <em>Pending → Harvesting → Dispatched → Delivered</em>.
                  Staff can only move an order forward (or cancel it before
                  dispatch), and delivered or cancelled orders are final.
                </li>
                <li>
                  <strong className="text-ink">Order cancellation:</strong>{' '}
                  Orders may be cancelled directly from{' '}
                  <Link to="/orders" className="text-forest font-semibold hover:underline">
                    My Orders
                  </Link>{' '}
                  while in <em>Pending</em> status (before harvest cut begins).
                  Because checkout takes no online payment, cancelling before
                  harvest costs nothing. Weekly standing plans can be paused or
                  modified with 48 hours notice on WhatsApp.
                </li>
              </ul>
            </div>
          </WmSurface>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 text-sm font-bold text-forest hover:text-forest-dark"
          >
            <span>Have a policy question? Contact our Bhubaneswar desk</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-terracotta hover:bg-terracotta-hover text-white text-sm font-semibold transition-colors"
          >
            <span>Browse Microgreens</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </WmContainer>
    </div>
  );
}
