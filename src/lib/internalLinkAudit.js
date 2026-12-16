const INTERNAL_ORIGIN = 'https://internal-link-audit.invalid';
const STATIC_ID_PATTERN = /\bid\s*=\s*(['"])([^'"]+)\1/g;
const ROUTE_PATTERN = /<Route\b[^>]*\bpath=["']([^"']+)["']/g;
const URL_ATTRIBUTE_PATTERN =
  /\b(?:to|href|src)\s*=\s*(?:\{\s*)?(['"`])(.*?)\1(?:\s*\})?/gs;
const URL_PROPERTY_PATTERN =
  /\b(?:to|href|src|image|icon)\s*:\s*(['"`])(.*?)\1/g;
const URL_CALL_PATTERN = /\bnavigate\(\s*(['"`])(.*?)\1/g;
const OG_IMAGE_PATTERN = /\bogImage\s*=\s*(['"`])(.*?)\1/g;

function routeToRegExp(route) {
  const segments = route.split('/').slice(1);
  const pattern = segments
    .map((segment) => {
      if (segment === '*') return '.*';
      if (segment.startsWith(':')) return '[^/]+';
      return segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('/');
  return new RegExp(`^/${pattern}/?$`);
}

export function extractRoutePaths(appSource) {
  return [...appSource.matchAll(ROUTE_PATTERN)].map((match) => match[1]);
}

export function extractInternalDestinations(source, filePath) {
  const matches = [
    ...source.matchAll(URL_ATTRIBUTE_PATTERN),
    ...source.matchAll(URL_PROPERTY_PATTERN),
    ...source.matchAll(URL_CALL_PATTERN),
    ...source.matchAll(OG_IMAGE_PATTERN),
  ].sort((a, b) => a.index - b.index);
  const seen = new Set();

  return matches.flatMap((match) => {
    const rawDestination = match[2];
    if (rawDestination.startsWith('#')) {
      return [{
        destination: rawDestination,
        pathname: '',
        hash: rawDestination.slice(1),
        filePath,
        line: source.slice(0, match.index).split('\n').length,
      }];
    }
    if (!rawDestination.startsWith('/') || rawDestination.startsWith('//')) return [];

    const key = `${match.index}:${rawDestination}`;
    if (seen.has(key)) return [];
    seen.add(key);

    const destination = rawDestination.replace(/\$\{[^}]*\}/g, 'link-audit-placeholder');
    try {
      const url = new URL(destination, INTERNAL_ORIGIN);
      if (url.origin !== INTERNAL_ORIGIN) return [];
      return [{
        destination,
        pathname: url.pathname,
        hash: url.hash.slice(1),
        filePath,
        line: source.slice(0, match.index).split('\n').length,
      }];
    } catch {
      return [{
        destination,
        pathname: '',
        hash: '',
        filePath,
        line: source.slice(0, match.index).split('\n').length,
      }];
    }
  });
}

export function collectStaticIds(sources) {
  const ids = new Set();
  for (const { source } of sources) {
    for (const match of source.matchAll(STATIC_ID_PATTERN)) ids.add(match[2]);
  }
  return ids;
}

export function auditInternalDestinations({
  sources,
  routePaths,
  anchorIds,
  publicAssets,
}) {
  const routes = routePaths.map((route) => ({
    path: route,
    pattern: routeToRegExp(route),
  }));
  const failures = [];
  let checked = 0;

  for (const { filePath, source } of sources) {
    for (const link of extractInternalDestinations(source, filePath)) {
      checked += 1;
      if (!link.pathname && !link.hash) {
        failures.push({ ...link, reason: 'invalid internal URL' });
        continue;
      }

      if (link.pathname) {
        const isAsset = /\.[a-z0-9]{2,8}$/i.test(link.pathname);
        if (isAsset) {
          if (!publicAssets.has(link.pathname)) {
            failures.push({ ...link, reason: 'static asset does not exist' });
          }
        } else if (!routes.some(({ pattern }) => pattern.test(link.pathname))) {
          failures.push({ ...link, reason: 'no matching application route' });
        }
      }

      if (link.hash && !anchorIds.has(link.hash)) {
        failures.push({ ...link, reason: `no matching element id "${link.hash}"` });
      }
    }
  }

  return { checked, failures };
}
