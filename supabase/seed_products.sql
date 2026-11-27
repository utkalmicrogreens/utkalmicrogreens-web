-- ============================================================================
-- UTKAL GREENS — SEED ALL 8 MICRO-GREEN VARIETIES INTO public.products
-- Paste into Supabase Dashboard → SQL Editor → Run (idempotent: safe to re-run)
-- ============================================================================

insert into public.products (
  id, slug, name, botanical_name, harvest_days, shelf_life_days, storage_temp,
  flavour, flavour_note, description, key_nutrients, culinary_uses, buyer_focus,
  prices, image, gallery, in_stock
)
values
  (
    'sunflower', 'sunflower', 'Sunflower', 'Helianthus annuus',
    '8–10 days', '7–9 days refrigerated', '2°C – 4°C',
    'Mild & Nutty', 'Nutty, crisp, and substantial with thick cotyledon leaves',
    'Black oil sunflower seeds sprouted in food-grade coco-peat trays. Yields a high-volume, crunchy shoot that holds up in warm grain bowls, gym meal-prep boxes, and wraps without wilting.',
    '["Vitamin E","Folate","Plant protein","Zinc"]'::jsonb,
    '["Post-workout protein bowls","Chicken and paneer wraps","Smoothie bar blends","Open-faced café sandwiches"]'::jsonb,
    '["Gyms & Smoothies","Cafés & Plating"]'::jsonb,
    '{"100g":160,"500g":680,"1kg":1250}'::jsonb,
    '/images/sunflower.webp', '["/images/sunflower.webp"]'::jsonb, true
  ),
  (
    'pea-shoots', 'pea-shoots', 'Pea Shoots', 'Pisum sativum',
    '10–12 days', '8–10 days refrigerated', '2°C – 4°C',
    'Sweet & Fresh', 'Sweet and crisp, tasting like fresh garden peas',
    'Tender tendrils and young leaves grown from speckled field peas. Popular with commercial kitchens for stir-fries, cold salads, and high-volume garnish because of its long shelf stability.',
    '["Vitamin C","Vitamin K","Beta-carotene","Dietary fibre"]'::jsonb,
    '["Wok stir-fries and ramen bowls","Fresh café salads","Gym meal-prep side greens","Soup and broth finishing"]'::jsonb,
    '["Gyms & Smoothies","Cafés & Plating","Indian Kitchens"]'::jsonb,
    '{"100g":140,"500g":600,"1kg":1100}'::jsonb,
    '/images/pea-shoots.webp', '["/images/pea-shoots.webp"]'::jsonb, true
  ),
  (
    'radish', 'crimson-radish', 'Crimson Radish', 'Raphanus sativus',
    '6–7 days', '7–9 days refrigerated', '2°C – 4°C',
    'Peppery & Sharp', 'Crisp, peppery bite with striking magenta-pink stems',
    'Fast-growing red-stemmed radish micro-greens with immediate peppery heat. Chefs use them to brighten plated dishes, tacos, chaat, and avocado toast without needing heavy dressings.',
    '["Vitamin C","Antioxidants","Vitamin B6","Potassium"]'::jsonb,
    '["Avocado toast and sourdough plating","Tacos, chaat, and cold starters","Tandoori platter garnish","Spicy salad mixes"]'::jsonb,
    '["Cafés & Plating","Indian Kitchens"]'::jsonb,
    '{"100g":150,"500g":640,"1kg":1180}'::jsonb,
    '/images/radish.webp', '["/images/radish.webp"]'::jsonb, true
  ),
  (
    'broccoli', 'broccoli', 'Broccoli', 'Brassica oleracea',
    '7–9 days', '6–8 days refrigerated', '2°C – 4°C',
    'Mild & Nutty', 'Mild, fresh brassica crunch with gentle earthiness',
    'Dense, tender shoots harvested right at peak sulforaphane concentration. Our #1 variety for gym smoothie bars, clinical nutrition programs, and daily home health routines.',
    '["Sulforaphane","Vitamin C","Vitamin K","Calcium"]'::jsonb,
    '["Daily green recovery smoothies","Omelettes and scrambled eggs","Buddha and macro bowls","Cold-pressed juices"]'::jsonb,
    '["Gyms & Smoothies","Cafés & Plating"]'::jsonb,
    '{"100g":180,"500g":780,"1kg":1450}'::jsonb,
    '/images/broccoli.webp', '["/images/broccoli.webp"]'::jsonb, true
  ),
  (
    'mustard', 'indian-mustard', 'Indian Mustard (Rai)', 'Brassica juncea',
    '6–8 days', '6–8 days refrigerated', '2°C – 4°C',
    'Peppery & Sharp', 'Sharp, wasabi-like mustard warmth with bright green leaves',
    'Authentic Indian rai micro-greens delivering a clean pungent kick that cuts through rich curries, grilled meats, and dal bowls.',
    '["Vitamin A","Vitamin C","Glucosinolates","Iron"]'::jsonb,
    '["Dal and curry finishing","Grilled tikka and kebab platters","Fusion burgers and sliders","Pickled-style salad bowls"]'::jsonb,
    '["Indian Kitchens","Cafés & Plating"]'::jsonb,
    '{"100g":130,"500g":560,"1kg":1020}'::jsonb,
    '/images/mustard.webp', '["/images/mustard.webp"]'::jsonb, true
  ),
  (
    'methi', 'fenugreek-methi', 'Fenugreek (Methi)', 'Trigonella foenum-graecum',
    '6–8 days', '6–8 days refrigerated', '2°C – 4°C',
    'Peppery & Sharp', 'Warm, aromatic methi notes with a pleasant light bitterness',
    'Young fenugreek shoots grown cleanly above coco-peat so there is zero grit or root bitterness. Ideal for Indian kitchens, paratha wraps, and metabolic health bowls.',
    '["Iron","Soluble fibre","Magnesium","Vitamin K"]'::jsonb,
    '["Indian thali and dal garnish","Paneer tikka and kathi rolls","Warm khichdi bowls","Ayurvedic green shots"]'::jsonb,
    '["Indian Kitchens","Gyms & Smoothies"]'::jsonb,
    '{"100g":130,"500g":550,"1kg":1000}'::jsonb,
    '/images/methi.webp', '["/images/methi.webp"]'::jsonb, true
  ),
  (
    'amaranth', 'red-amaranth', 'Red Amaranth', 'Amaranthus tricolor',
    '8–10 days', '6–8 days refrigerated', '2°C – 4°C',
    'Mild & Nutty', 'Delicate earthy sweetness with deep ruby-red leaves',
    'Vibrant crimson shoots prized by fine-dining chefs and specialty cafés for unmistakable colour contrast on hummus plates, risottos, and cold desserts.',
    '["Vitamin K","Vitamin C","Betalains","Iron"]'::jsonb,
    '["Fine-dining plate finishing","Hummus and mezze boards","Burrata and fruit salads","Artisan flatbreads"]'::jsonb,
    '["Cafés & Plating","Indian Kitchens"]'::jsonb,
    '{"100g":190,"500g":820,"1kg":1520}'::jsonb,
    '/images/amaranth.webp', '["/images/amaranth.webp"]'::jsonb, true
  ),
  (
    'wheatgrass', 'wheatgrass', 'Wheatgrass', 'Triticum aestivum',
    '7–9 days', '7–10 days refrigerated', '2°C – 4°C',
    'Sweet & Fresh', 'Clean, naturally sweet green grass note with high juice yield',
    'Thick, chlorophyll-rich blades harvested at peak sweetness before jointing. Supplied fresh-cut for cold-press juice bars, gyms, and daily morning wellness shots.',
    '["Chlorophyll","Vitamin A","Vitamin E","Amino acids"]'::jsonb,
    '["Cold-pressed 30 ml wellness shots","Gym smoothie bar boosters","Citrus-ginger green juices","Detox hydration blends"]'::jsonb,
    '["Gyms & Smoothies"]'::jsonb,
    '{"100g":120,"500g":520,"1kg":950}'::jsonb,
    '/images/wheatgrass.webp', '["/images/wheatgrass.webp"]'::jsonb, true
  )
on conflict (id) do nothing;
