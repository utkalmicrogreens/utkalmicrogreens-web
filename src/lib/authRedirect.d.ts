export function getSafeReturnPath(from: unknown): string;
export function getPostAuthPath(
  role: 'buyer' | 'owner' | 'manager' | 'editor' | 'fulfillment',
  from: unknown,
  hasPendingItems: boolean
): string;
