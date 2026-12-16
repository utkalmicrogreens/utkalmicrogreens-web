import assert from 'node:assert/strict';
import test from 'node:test';
import { getShopRouteFilters } from './shopRouteFilters.js';

test('reads all supported shop filters from the URL', () => {
  assert.deepEqual(
    getShopRouteFilters(
      new URLSearchParams(
        'q=pea&buyer=Gyms+%26+Smoothies&flavour=Peppery+%26+Sharp&pack=1kg&saved=1'
      )
    ),
    {
      query: 'pea',
      buyerFilter: 'Gyms & Smoothies',
      flavourFilter: 'Peppery & Sharp',
      globalPack: '1kg',
      savedOnly: true,
    }
  );
});

test('clears stale filters when Shop all navigates to an unfiltered shop URL', () => {
  assert.deepEqual(getShopRouteFilters(new URLSearchParams()), {
    query: '',
    buyerFilter: 'All',
    flavourFilter: 'All',
    globalPack: '500g',
    savedOnly: false,
  });
});

test('clears invalid query filter values instead of retaining previous selections', () => {
  assert.deepEqual(
    getShopRouteFilters(
      new URLSearchParams('buyer=invalid&flavour=unknown&pack=2kg&saved=true')
    ),
    {
      query: '',
      buyerFilter: 'All',
      flavourFilter: 'All',
      globalPack: '500g',
      savedOnly: false,
    }
  );
});
