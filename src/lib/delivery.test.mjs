import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateIndianPin } from './delivery.ts';

test('PIN format matches checkout and trims outside spaces', () => {
  for (const value of ['', '75102', '000000', '999999', '75 024', '7510241', '75102A']) {
    assert.equal(evaluateIndianPin(value).ok, false);
  }
  assert.equal(evaluateIndianPin(' 751024 ').pinCode, '751024');
});

test('regional estimates never promise a slot or verify coverage', () => {
  for (const [pin, hours] of [['751024','24 hours'], ['560001','24–36 hours']]) {
    const result = evaluateIndianPin(pin);
    assert.equal(result.ok, true);
    assert.ok(result.message.includes(hours + ' after dispatch'));
    assert.match(result.message, /Confirm coverage/);
    assert.doesNotMatch(result.message, /tomorrow|7 AM/i);
  }
});

test('unmapped PINs may be saved without inventing a delivery time', () => {
  const result = evaluateIndianPin('641001');
  assert.equal(result.ok, true);
  assert.match(result.message, /don’t have a delivery estimate/);
  assert.doesNotMatch(result.etaShort, /hours|hrs|days/);
});
