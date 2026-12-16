import type { BuyerFocus, FlavourProfile, PackSize } from '../data/products';

export function getShopRouteFilters(searchParams: URLSearchParams): {
  query: string;
  buyerFilter: 'All' | BuyerFocus;
  flavourFilter: 'All' | FlavourProfile;
  globalPack: PackSize;
  savedOnly: boolean;
};
