import assert from 'node:assert/strict';
import test from 'node:test';
import { getPostAuthPath, getSafeReturnPath } from './authRedirect.js';

test('returns a checkout destination with its query and hash', () => {
  assert.equal(
    getSafeReturnPath({
      pathname: '/checkout',
      search: '?offer=trial',
      hash: '#delivery',
    }),
    '/checkout?offer=trial#delivery'
  );
});

test('returns a product destination with its query and hash', () => {
  assert.equal(
    getSafeReturnPath({
      pathname: '/product/sunflower',
      search: '?pack=500g',
      hash: '#reviews',
    }),
    '/product/sunflower?pack=500g#reviews'
  );
});

test('uses the shop fallback when no return location is available', () => {
  assert.equal(getSafeReturnPath(undefined), '/shop');
  assert.equal(getSafeReturnPath({}), '/shop');
});

test('rejects external, malformed, and unsafe locations', () => {
  for (const pathname of [
    'https://example.com',
    '//example.com/path',
    '/\\\\example.com/path',
    '/product/sunflower?next=/admin',
  ]) {
    assert.equal(getSafeReturnPath({ pathname }), '/shop');
  }
});

test('avoids redirect loops and buyer redirects into staff-only pages', () => {
  for (const pathname of [
    '/login',
    '/login/',
    '/admin',
    '/admin/products/1/edit',
    '/%61dmin',
  ]) {
    assert.equal(getSafeReturnPath({ pathname }), '/shop');
  }
});

test('preserves the intended buyer destination after sign-in or sign-up', () => {
  assert.equal(
    getPostAuthPath('buyer', { pathname: '/product/pea-shoots' }, false),
    '/product/pea-shoots'
  );
  assert.equal(
    getPostAuthPath('buyer', { pathname: '/checkout' }, false),
    '/checkout'
  );
});

test('keeps existing staff and pending-cart redirect priorities', () => {
  assert.equal(
    getPostAuthPath('manager', { pathname: '/product/sunflower' }, false),
    '/admin'
  );
  assert.equal(
    getPostAuthPath('buyer', { pathname: '/product/sunflower' }, true),
    '/cart'
  );
  assert.equal(
    getPostAuthPath('owner', { pathname: '/checkout' }, true),
    '/admin'
  );
});
