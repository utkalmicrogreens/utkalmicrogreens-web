/**
 * Single Source of Truth for Utkal Microgreens customer promises,
 * staffed support hours, replacement window, and preparation guidance.
 * Referenced across Home FAQ, Product Pages, Cart, Checkout, Contact, About & Policies.
 */
const claimHours = 6;

export const BRAND_PROMISES = {
  brandName: 'Utkal Microgreens',
  shortName: 'Utkal Microgreens',
  location: 'Bhubaneswar, Odisha, India',
  facilityAddress: 'Patia Indoor Grow Facility, Bhubaneswar, Odisha 751024',
  supportHours: 'Mon–Sat · 7:00 AM – 7:00 PM IST',
  responseSla: 'Replies within 2 hours during staffed hours (Mon–Sat, 7:00 AM – 7:00 PM IST)',
  replacementWindowHours: claimHours,
  replacementSummary:
    `Send your order ID and a clear photo by WhatsApp or email within ${claimHours} hours of delivery. Choose a priority replacement at the next 5:00 AM harvest, full credit or a refund for the affected packs.`,
  preparationGuidance:
    'Harvested dry above the coco-peat line so leaves stay crisp in transit. Following FSSAI fresh-produce guidance, give shoots a gentle cool-water rinse right before eating or plating.',
  supportPhoneDisplay: '+91 98610 00000',
  supportPhoneHref: 'tel:+919861000000',
  whatsappDigits: '919861000000',
  supportEmail: 'desk@utkalgreens.in',
  ordersEmail: 'orders@utkalgreens.in',
  taxNote: '0% GST · Fresh Agricultural Produce (Exempt)',
} as const;
