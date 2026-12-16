const BUYER_FILTERS = [
  'All',
  'Gyms & Smoothies',
  'Cafés & Plating',
  'Indian Kitchens',
];
const FLAVOUR_FILTERS = [
  'Mild & Nutty',
  'Peppery & Sharp',
  'Sweet & Fresh',
];
const PACK_SIZES = ['100g', '500g', '1kg'];

export function getShopRouteFilters(searchParams) {
  const buyer = searchParams.get('buyer');
  const flavour = searchParams.get('flavour');
  const pack = searchParams.get('pack');

  return {
    query: searchParams.get('q') ?? '',
    buyerFilter: BUYER_FILTERS.includes(buyer) ? buyer : 'All',
    flavourFilter: FLAVOUR_FILTERS.includes(flavour) ? flavour : 'All',
    globalPack: PACK_SIZES.includes(pack) ? pack : '500g',
    savedOnly: searchParams.get('saved') === '1',
  };
}
