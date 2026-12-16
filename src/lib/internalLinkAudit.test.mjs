import assert from 'node:assert/strict';
import test from 'node:test';
import {
  auditInternalDestinations,
  collectStaticIds,
  extractInternalDestinations,
  extractRoutePaths,
} from './internalLinkAudit.js';

test('extracts application route definitions, including dynamic segments', () => {
  assert.deepEqual(
    extractRoutePaths(
      '<Route path="/" /><Route path="/shop" /><Route path="/product/:slug" />'
    ),
    ['/', '/shop', '/product/:slug']
  );
});

test('extracts static and templated internal destinations with line numbers', () => {
  const links = extractInternalDestinations(
    '<Link to="/shop" />\n<Link to={`/product/${product.slug}`} />',
    'src/pages/example.tsx'
  );
  assert.deepEqual(
    links.map(({ destination, pathname, line }) => ({ destination, pathname, line })),
    [
      { destination: '/shop', pathname: '/shop', line: 1 },
      {
        destination: '/product/link-audit-placeholder',
        pathname: '/product/link-audit-placeholder',
        line: 2,
      },
    ]
  );
});

test('ignores external URLs and checks route, asset, and fragment targets', () => {
  const sources = [
    {
      filePath: 'src/page.tsx',
      source:
        '<Link to="/shop" /><Link to="/product/sunflower#reviews" /><a href="#reviews" /><a href="/images/brand.png" /><a href="https://example.com" />',
    },
    {
      filePath: 'src/product.tsx',
      source: '<section id="reviews" />',
    },
  ];

  const result = auditInternalDestinations({
    sources,
    routePaths: ['/', '/shop', '/product/:slug'],
    anchorIds: collectStaticIds(sources),
    publicAssets: new Set(['/images/brand.png']),
  });

  assert.equal(result.checked, 4);
  assert.deepEqual(result.failures, []);
});

test('reports broken routes, missing files, and missing fragments', () => {
  const result = auditInternalDestinations({
    sources: [
      {
        filePath: 'src/page.tsx',
        source:
          '<Link to="/missing" /><a href="/images/missing.webp" /><Link to="/shop#unknown" /><a href="#missing-fragment" />',
      },
    ],
    routePaths: ['/', '/shop'],
    anchorIds: new Set(),
    publicAssets: new Set(),
  });

  assert.deepEqual(
    result.failures.map((failure) => failure.reason),
    [
      'no matching application route',
      'static asset does not exist',
      'no matching element id "unknown"',
      'no matching element id "missing-fragment"',
    ]
  );
});
