const DEFAULT_RETURN_PATH = '/shop';
const INTERNAL_ORIGIN = 'https://utkal-greens.invalid';
const STAFF_ROLES = new Set(['owner', 'manager', 'editor', 'fulfillment']);

export function getSafeReturnPath(from) {
  if (!from || typeof from !== 'object') return DEFAULT_RETURN_PATH;

  const { pathname, search, hash } = from;
  if (
    typeof pathname !== 'string' ||
    !pathname.startsWith('/') ||
    pathname.startsWith('//') ||
    pathname.includes('\\') ||
    pathname.includes('?') ||
    pathname.includes('#')
  ) {
    return DEFAULT_RETURN_PATH;
  }

  const safeSearch =
    typeof search === 'string' && (search === '' || search.startsWith('?'))
      ? search
      : '';
  const safeHash =
    typeof hash === 'string' && (hash === '' || hash.startsWith('#'))
      ? hash
      : '';

  try {
    const destination = new URL(
      `${pathname}${safeSearch}${safeHash}`,
      INTERNAL_ORIGIN
    );
    if (destination.origin !== INTERNAL_ORIGIN) return DEFAULT_RETURN_PATH;

    let decodedPathname;
    try {
      decodedPathname = decodeURIComponent(destination.pathname);
    } catch {
      return DEFAULT_RETURN_PATH;
    }

    const normalizedPathname = decodedPathname.replace(/\/+$/, '').toLowerCase();
    if (
      normalizedPathname === '/login' ||
      normalizedPathname.startsWith('/login/') ||
      normalizedPathname === '/admin' ||
      normalizedPathname.startsWith('/admin/')
    ) {
      return DEFAULT_RETURN_PATH;
    }

    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return DEFAULT_RETURN_PATH;
  }
}

export function getPostAuthPath(role, from, hasPendingItems) {
  if (STAFF_ROLES.has(role)) return '/admin';
  if (hasPendingItems) return '/cart';
  return getSafeReturnPath(from);
}
