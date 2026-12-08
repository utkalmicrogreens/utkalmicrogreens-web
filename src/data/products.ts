export type PackSize = '100g' | '500g' | '1kg';

export type BuyerFocus = 'Gyms & Smoothies' | 'Cafés & Plating' | 'Indian Kitchens';

export type FlavourProfile = 'Mild & Nutty' | 'Peppery & Sharp' | 'Sweet & Fresh';

export interface MicrogreenProduct {
  id: string;
  slug: string;
  name: string;
  botanicalName: string;
  harvestDays: string;
  shelfLifeDays: string;
  storageTemp: string;
  flavour: FlavourProfile;
  flavourNote: string;
  description: string;
  keyNutrients: string[];
  culinaryUses: string[];
  buyerFocus: BuyerFocus[];
  prices: Record<PackSize, number>;
  stemColor: string;
  leafColor: string;
  trayBg: string;
  image: string;
  gallery?: string[];
  videoUrl?: string;
  inStock?: boolean;
}

export const PACK_LABELS: Record<PackSize, string> = {
  '100g': '100 g punnet',
  '500g': '500 g kitchen pack',
  '1kg': '1 kg bulk tray',
};

export const PRODUCTS: MicrogreenProduct[] = [
  {
    id: 'sunflower',
    slug: 'sunflower',
    name: 'Sunflower',
    botanicalName: 'Helianthus annuus',
    harvestDays: '8–10 days',
    shelfLifeDays: '7–9 days refrigerated',
    storageTemp: '2°C – 4°C',
    flavour: 'Mild & Nutty',
    flavourNote: 'Nutty, crisp, and substantial with thick cotyledon leaves',
    description:
      'Black oil sunflower seeds sprouted in food-grade coco-peat trays. Yields a high-volume, crunchy shoot that holds up in warm grain bowls, gym meal-prep boxes, and wraps without wilting.',
    keyNutrients: ['Vitamin E', 'Folate', 'Plant protein', 'Zinc'],
    culinaryUses: [
      'Post-workout protein bowls',
      'Chicken and paneer wraps',
      'Smoothie bar blends',
      'Open-faced café sandwiches',
    ],
    buyerFocus: ['Gyms & Smoothies', 'Cafés & Plating'],
    prices: {
      '100g': 160,
      '500g': 680,
      '1kg': 1250,
    },
    stemColor: '#d7cf74',
    leafColor: '#5c8c2a',
    trayBg: '#e8efe2',
    image: '/images/sunflower.webp',
  },
  {
    id: 'pea-shoots',
    slug: 'pea-shoots',
    name: 'Pea Shoots',
    botanicalName: 'Pisum sativum',
    harvestDays: '10–12 days',
    shelfLifeDays: '8–10 days refrigerated',
    storageTemp: '2°C – 4°C',
    flavour: 'Sweet & Fresh',
    flavourNote: 'Sweet and crisp, tasting like fresh garden peas',
    description:
      'Tender tendrils and young leaves grown from speckled field peas. Popular with commercial kitchens for stir-fries, cold salads, and high-volume garnish because of its long shelf stability.',
    keyNutrients: ['Vitamin C', 'Vitamin K', 'Beta-carotene', 'Dietary fibre'],
    culinaryUses: [
      'Wok stir-fries and ramen bowls',
      'Fresh café salads',
      'Gym meal-prep side greens',
      'Soup and broth finishing',
    ],
    buyerFocus: ['Gyms & Smoothies', 'Cafés & Plating', 'Indian Kitchens'],
    prices: {
      '100g': 140,
      '500g': 600,
      '1kg': 1100,
    },
    stemColor: '#86b85a',
    leafColor: '#4d8c31',
    trayBg: '#e4ede0',
    image: '/images/pea-shoots.webp',
  },
  {
    id: 'radish',
    slug: 'crimson-radish',
    name: 'Crimson Radish',
    botanicalName: 'Raphanus sativus',
    harvestDays: '5–7 days',
    shelfLifeDays: '6–8 days refrigerated',
    storageTemp: '2°C – 4°C',
    flavour: 'Peppery & Sharp',
    flavourNote: 'Bright, peppery bite similar to fresh mooli or raw radish',
    description:
      'Fast-growing red-stemmed radish shoots with deep green leaves. Adds immediate heat and colour contrast to plates, chaats, tacos, and savoury breakfast toast without needing extra dressing.',
    keyNutrients: ['Vitamin C', 'Vitamin B6', 'Potassium', 'Isothiocyanates'],
    culinaryUses: [
      'Avocado and egg toast',
      'Modern Indian chaat and kebabs',
      'Tacos and sourdough flatbreads',
      'Cold-pressed green shots',
    ],
    buyerFocus: ['Cafés & Plating', 'Indian Kitchens'],
    prices: {
      '100g': 150,
      '500g': 640,
      '1kg': 1180,
    },
    stemColor: '#c94f6d',
    leafColor: '#3f7c3c',
    trayBg: '#f0e6e7',
    image: '/images/radish.webp',
  },
  {
    id: 'broccoli',
    slug: 'broccoli',
    name: 'Broccoli',
    botanicalName: 'Brassica oleracea var. italica',
    harvestDays: '7–10 days',
    shelfLifeDays: '7–9 days refrigerated',
    storageTemp: '2°C – 4°C',
    flavour: 'Mild & Nutty',
    flavourNote: 'Mild, clean brassica flavour like young cabbage',
    description:
      'Grown specifically for nutrition-focused buyers such as fitness studio smoothie counters and clinical meal-prep kitchens. Mild taste blends easily into fruit or whey smoothies without overpowering them.',
    keyNutrients: ['Glucoraphanin', 'Vitamin C', 'Vitamin K', 'Folate'],
    culinaryUses: [
      'Gym smoothie counters',
      'Pre-portioned macro bowls',
      'Cold-pressed vegetable juices',
      'Omelettes and frittatas',
    ],
    buyerFocus: ['Gyms & Smoothies'],
    prices: {
      '100g': 180,
      '500g': 780,
      '1kg': 1450,
    },
    stemColor: '#81b26b',
    leafColor: '#386e44',
    trayBg: '#e2ebe4',
    image: '/images/broccoli.webp',
  },
  {
    id: 'mustard',
    slug: 'indian-mustard',
    name: 'Indian Mustard',
    botanicalName: 'Brassica juncea',
    harvestDays: '6–8 days',
    shelfLifeDays: '6–7 days refrigerated',
    storageTemp: '2°C – 4°C',
    flavour: 'Peppery & Sharp',
    flavourNote: 'Sharp, pungent mustard heat with a clean finish',
    description:
      'Cultivated from Indian rai seed. Delivers a concentrated mustard-wasabi warmth suited to Indian restaurant kitchens, grilled meats, fish tikka plating, and spiced sandwich spreads.',
    keyNutrients: ['Vitamin A', 'Vitamin C', 'Calcium', 'Glucosinolates'],
    culinaryUses: [
      'Tandoor and grill plating',
      'Mustard-dressed salads',
      'Egg and cheese sandwiches',
      'Rice bowls and curries',
    ],
    buyerFocus: ['Indian Kitchens', 'Cafés & Plating'],
    prices: {
      '100g': 130,
      '500g': 560,
      '1kg': 1020,
    },
    stemColor: '#98bf62',
    leafColor: '#568c3e',
    trayBg: '#e7eee0',
    image: '/images/mustard.webp',
  },
  {
    id: 'amaranth',
    slug: 'red-amaranth',
    name: 'Red Amaranth',
    botanicalName: 'Amaranthus tricolor',
    harvestDays: '8–12 days',
    shelfLifeDays: '5–7 days refrigerated',
    storageTemp: '3°C – 5°C',
    flavour: 'Mild & Nutty',
    flavourNote: 'Mildly earthy, delicate leaf with deep crimson colour',
    description:
      'Fine-stemmed crimson micro-greens grown for visual contrast on restaurant plates and dessert-bar garnishes. Delicate texture; best added just before service.',
    keyNutrients: ['Iron', 'Vitamin K', 'Vitamin C', 'Betalains'],
    culinaryUses: [
      'Fine dining plate garnish',
      'Hummus and mezze platters',
      'Savoury tartlets and canapés',
      'Light citrus salads',
    ],
    buyerFocus: ['Cafés & Plating'],
    prices: {
      '100g': 190,
      '500g': 820,
      '1kg': 1520,
    },
    stemColor: '#a8324a',
    leafColor: '#86253c',
    trayBg: '#efe4e5',
    image: '/images/amaranth.webp',
  },
  {
    id: 'methi',
    slug: 'fenugreek-methi',
    name: 'Fenugreek (Methi)',
    botanicalName: 'Trigonella foenum-graecum',
    harvestDays: '7–9 days',
    shelfLifeDays: '6–8 days refrigerated',
    storageTemp: '2°C – 4°C',
    flavour: 'Peppery & Sharp',
    flavourNote: 'Warm, familiar fenugreek aroma with mild bitterness',
    description:
      'Young methi shoots harvested before true leaves toughen. Designed for Indian hotel kitchens, cloud kitchens, and thali plating where fresh methi aroma is needed without woody stems.',
    keyNutrients: ['Iron', 'Magnesium', 'Dietary fibre', 'Plant saponins'],
    culinaryUses: [
      'Dal and sabzi finishing',
      'Paratha and flatbread fillings',
      'Chaat and raita garnish',
      'High-protein khichdi bowls',
    ],
    buyerFocus: ['Indian Kitchens', 'Gyms & Smoothies'],
    prices: {
      '100g': 130,
      '500g': 550,
      '1kg': 1000,
    },
    stemColor: '#8db45e',
    leafColor: '#487f39',
    trayBg: '#e5ece0',
    image: '/images/methi.webp',
  },
  {
    id: 'wheatgrass',
    slug: 'wheatgrass',
    name: 'Wheatgrass',
    botanicalName: 'Triticum aestivum',
    harvestDays: '7–10 days',
    shelfLifeDays: '7 days cut / 10 days live tray',
    storageTemp: '2°C – 4°C',
    flavour: 'Sweet & Fresh',
    flavourNote: 'Clean, mildly sweet grassy juice profile',
    description:
      'Dense, bright-green blades grown for cold-press juice bars and gym recovery counters. Available fresh-cut in bulk packs or as live harvestable trays for on-site juicing.',
    keyNutrients: ['Chlorophyll', 'Vitamin A', 'Vitamin E', 'Magnesium'],
    culinaryUses: [
      '30 ml morning wellness shots',
      'Post-cardio green blends',
      'Cold-pressed fruit and ginger juices',
    ],
    buyerFocus: ['Gyms & Smoothies'],
    prices: {
      '100g': 120,
      '500g': 520,
      '1kg': 950,
    },
    stemColor: '#5ea142',
    leafColor: '#35742c',
    trayBg: '#e1ede0',
    image: '/images/wheatgrass.webp',
  },
];

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi (NCT)',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu & Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
