const dsn = import.meta.env.VITE_SENTRY_DSN;

type SentryModule = typeof import("@sentry/react");

let sentry: SentryModule | null = null;

/**
 * Load and start Sentry only when a DSN is configured. The SDK is imported
 * dynamically so it never sits on the storefront's critical path.
 */
export const initSentry = async (): Promise<SentryModule | null> => {
  if (!dsn) return null;
  if (sentry) return sentry;

  const Sentry = await import("@sentry/react");
  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    tracesSampleRate: 0.25,
    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.replayIntegration({
        maskAllText: true,
        blockAllMedia: true,
      }),
    ],
    replaysSessionSampleRate: 0.05,
    replaysOnErrorSampleRate: 1.0,
  });
  sentry = Sentry;
  return Sentry;
};

export const captureException = async (
  error: unknown,
  extra?: Record<string, unknown>
): Promise<void> => {
  const Sentry = await initSentry();
  if (!Sentry) return;
  Sentry.captureException(error, extra ? { extra } : undefined);
};
