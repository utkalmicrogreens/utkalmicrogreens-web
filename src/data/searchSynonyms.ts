import { MicrogreenProduct } from './products';

/**
 * Postel's Law for Indian shoppers:
 * Map common Hindi/Indian culinary names and use-case terms to micro-green IDs
 * so searching "mooli", "rai", "matar", "gehun", or "smoothie" always finds the right pack.
 */
const PRODUCT_SYNONYMS: Record<string, string[]> = {
  radish: ['mooli', 'muli', 'spicy', 'chaat', 'taco', 'toast', 'pink', 'red stem'],
  mustard: ['rai', 'sarson', 'sarso', 'wasabi', 'tandoor', 'tikka', 'pungent'],
  'pea-shoots': ['matar', 'peas', 'garden pea', 'tendril', 'salad', 'stir fry', 'ramen'],
  sunflower: ['surajmukhi', 'protein', 'crunchy', 'nutty', 'wrap', 'grain bowl', 'gym'],
  wheatgrass: ['gehun', 'gehu', 'juice', 'shot', 'wellness', 'detox', 'chlorophyll', 'live tray'],
  amaranth: ['chaulai', 'lal saag', 'red leaf', 'garnish', 'plating', 'fine dining', 'iron'],
  methi: ['fenugreek', 'kasuri', 'dal', 'sabzi', 'paratha', 'khichdi', 'indian'],
  broccoli: ['gobhi', 'gobi', 'smoothie', 'gym', 'sulforaphane', 'glucoraphanin', 'macro', 'shake'],
};

export function matchesProductQuery(
  product: MicrogreenProduct,
  rawQuery: string
): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;

  const synonyms = PRODUCT_SYNONYMS[product.id] || [];
  return (
    product.name.toLowerCase().includes(q) ||
    product.botanicalName.toLowerCase().includes(q) ||
    product.flavour.toLowerCase().includes(q) ||
    product.flavourNote.toLowerCase().includes(q) ||
    product.keyNutrients.some((n) => n.toLowerCase().includes(q)) ||
    product.culinaryUses.some((u) => u.toLowerCase().includes(q)) ||
    synonyms.some((s) => s.includes(q) || q.includes(s))
  );
}
