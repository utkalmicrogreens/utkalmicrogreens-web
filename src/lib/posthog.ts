import posthog from 'posthog-js';

const posthogToken = (import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN ?? '').trim();
const posthogHost = (import.meta.env.VITE_PUBLIC_POSTHOG_HOST ?? '').trim();

export const isPostHogConfigured = Boolean(posthogToken && posthogHost);

if (isPostHogConfigured) {
  posthog.init(posthogToken, {
    api_host: posthogHost,
    defaults: '2025-05-24',
    // Global error tracking: uncaught errors and unhandled promise rejections
    capture_exceptions: true,
  });
} else if (import.meta.env.DEV) {
  const missing = !posthogToken
    ? 'VITE_PUBLIC_POSTHOG_PROJECT_TOKEN'
    : 'VITE_PUBLIC_POSTHOG_HOST';
  throw new Error(
    `${missing} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missing} is configured`
  );
}

export { posthog };
