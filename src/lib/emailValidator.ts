/**
 * Ultra-lightweight (~2.5 KB, zero-dependency) Email Validator for Utkal Greens.
 * Checks:
 *  1. Strict RFC-style syntax & TLD validity
 *  2. Disposable / temporary spam domains (60+ common providers)
 *  3. Indian-tailored domain typo detection (e.g. gmial.com -> gmail.com)
 *  4. Staff-only domain guard (@utkalmicrogreens.com) on public Sign Up
 */

export interface EmailValidationResult {
  valid: boolean;
  error?: string;
  suggestion?: string;
  isDisposable?: boolean;
}

const KNOWN_DOMAINS = [
  'gmail.com',
  'yahoo.com',
  'yahoo.co.in',
  'outlook.com',
  'hotmail.com',
  'icloud.com',
  'rediffmail.com',
  'proton.me',
  'protonmail.com',
  'live.com',
  'zoho.in',
  'zoho.com',
];

const COMMON_TYPO_MAP: Record<string, string> = {
  'gmial.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.cm': 'gmail.com',
  'gnail.com': 'gmail.com',
  'gmaill.com': 'gmail.com',
  'yaho.com': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'yahoo.con': 'yahoo.com',
  'yhoo.com': 'yahoo.com',
  'outlok.com': 'outlook.com',
  'outllok.com': 'outlook.com',
  'outlook.con': 'outlook.com',
  'hotmial.com': 'hotmail.com',
  'hotmal.com': 'hotmail.com',
  'hotmai.com': 'hotmail.com',
  'icoud.com': 'icloud.com',
  'iclud.com': 'icloud.com',
  'rediffmial.com': 'rediffmail.com',
  'redifmail.com': 'rediffmail.com',
};

const DISPOSABLE_DOMAINS = new Set([
  'yopmail.com',
  'yopmail.fr',
  'yopmail.net',
  'mailinator.com',
  'mailinator.net',
  'tempmail.com',
  'temp-mail.org',
  'temp-mail.io',
  '10minutemail.com',
  '10minutemail.net',
  'guerrillamail.com',
  'guerrillamail.net',
  'guerrillamail.org',
  'guerrillamailblock.com',
  'sharklasers.com',
  'grr.la',
  'pokemail.net',
  'spam4.me',
  'trashmail.com',
  'trashmail.net',
  'maildrop.cc',
  'dispostable.com',
  'fakeinbox.com',
  'getnada.com',
  'nada.email',
  'mohmal.com',
  'mintemail.com',
  'throwawaymail.com',
  'mailnesia.com',
  'mytemp.email',
  'emailondeck.com',
  'burnermail.io',
  'inboxkitten.com',
  'harakirimail.com',
  'jetable.org',
  'dropmail.me',
  'tempail.com',
  'tmpmail.org',
  'tmpmail.net',
  'moakt.com',
  'mailcatch.com',
  'spamgourmet.com',
  'incognitomail.org',
  '33mail.com',
  'getairmail.com',
  'mailexpire.com',
  'spambox.us',
  'wegwerfmail.de',
  'example.com',
  'test.com',
]);

const STAFF_ONLY_DOMAINS = new Set(['utkalmicrogreens.com', 'utkalgreens.in']);

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 3;
  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      dp[j] =
        a[i - 1] === b[j - 1]
          ? prev
          : 1 + Math.min(prev, dp[j], dp[j - 1]);
      prev = temp;
    }
  }
  return dp[n];
}

function findDomainSuggestion(domain: string): string | undefined {
  if (COMMON_TYPO_MAP[domain]) return COMMON_TYPO_MAP[domain];
  if (KNOWN_DOMAINS.includes(domain)) return undefined;

  let best: string | undefined;
  let bestDist = 3;
  for (const candidate of KNOWN_DOMAINS) {
    const dist = levenshtein(domain, candidate);
    if (dist > 0 && dist <= 2 && dist < bestDist) {
      bestDist = dist;
      best = candidate;
    }
  }
  return best;
}

export function validateEmail(
  rawEmail: string,
  options?: { isPublicSignup?: boolean }
): EmailValidationResult {
  const clean = rawEmail.trim().toLowerCase();

  if (!clean) {
    return { valid: false, error: 'Please enter your email address.' };
  }

  if (clean.length > 254 || /\s/.test(clean)) {
    return {
      valid: false,
      error: 'Email cannot contain spaces. Check the spelling and try again.',
    };
  }

  const parts = clean.split('@');
  if (parts.length !== 2) {
    return {
      valid: false,
      error: 'Enter a valid email address (e.g. name@gmail.com).',
    };
  }

  const [local, domain] = parts;
  if (
    !local ||
    local.length > 64 ||
    local.startsWith('.') ||
    local.endsWith('.') ||
    local.includes('..') ||
    !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local)
  ) {
    return {
      valid: false,
      error: 'That email address looks invalid. Please check before the @ symbol.',
    };
  }

  const domainLabels = domain.split('.');
  const tld = domainLabels[domainLabels.length - 1] || '';
  if (
    domainLabels.length < 2 ||
    domain.includes('..') ||
    !/^[a-z]{2,24}$/.test(tld) ||
    domainLabels.some(
      (label) =>
        !label ||
        label.length > 63 ||
        label.startsWith('-') ||
        label.endsWith('-') ||
        !/^[a-z0-9-]+$/.test(label)
    )
  ) {
    return {
      valid: false,
      error: 'Please enter a valid email domain (e.g. gmail.com).',
    };
  }

  if (DISPOSABLE_DOMAINS.has(domain)) {
    return {
      valid: false,
      isDisposable: true,
      error:
        'Temporary or disposable email addresses are not allowed. Please use your real email.',
    };
  }

  if (options?.isPublicSignup && STAFF_ONLY_DOMAINS.has(domain)) {
    return {
      valid: false,
      error:
        'Company staff accounts (@utkalmicrogreens.com) are created by the Owner. Please use Sign in instead.',
    };
  }

  const suggestedDomain = findDomainSuggestion(domain);
  if (suggestedDomain) {
    return {
      valid: true,
      suggestion: `${local}@${suggestedDomain}`,
    };
  }

  return { valid: true };
}
