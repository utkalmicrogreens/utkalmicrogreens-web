import test from 'node:test';
import assert from 'node:assert/strict';
import { canBuyerCancel, getAllowedNextStatuses, CHECKOUT_PAYMENT_MODEL } from './orderLifecycle.ts';

test('buyers can cancel only pending orders', () => {
  for (const status of ['Pending', 'Harvesting', 'Dispatched', 'Delivered', 'Cancelled']) {
    assert.equal(canBuyerCancel(status), status === 'Pending');
  }
});

test('fulfillment advances one stage and cannot reopen closed orders', () => {
  for (const [current, next] of Object.entries({
    Pending: ['Harvesting'], Harvesting: ['Dispatched'], Dispatched: ['Delivered'], Delivered: [], Cancelled: []
  })) assert.deepEqual(getAllowedNextStatuses(current, 'fulfillment'), next);
});

test('managers may cancel during harvest while catalog editors cannot change orders', () => {
  assert.ok(getAllowedNextStatuses('Harvesting', 'manager').includes('Cancelled'));
  assert.deepEqual(getAllowedNextStatuses('Harvesting', 'editor'), []);
});

test('both checkout buttons describe payment on delivery', () => {
  for (const cta of [CHECKOUT_PAYMENT_MODEL.ctaSolo, CHECKOUT_PAYMENT_MODEL.ctaBulk]) {
    assert.match(cta, /pay on delivery/i);
  }
});
