type AnalyticsModule = {
  logEvent: (name: string, params?: Record<string, string | number>) => void;
};

let analytics: AnalyticsModule | null = null;
let crashlytics: { log: (msg: string) => void; recordError: (e: Error) => void } | null =
  null;

function loadNativeModules() {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const firebaseAnalytics = require('@react-native-firebase/analytics').default;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const firebaseCrashlytics = require('@react-native-firebase/crashlytics').default;
    analytics = firebaseAnalytics();
    crashlytics = firebaseCrashlytics();
  } catch {
    analytics = null;
    crashlytics = null;
  }
}

loadNativeModules();

export function logEvent(
  name: 'scan_started' | 'scan_saved' | 'parse_error',
  params?: Record<string, string | number>
) {
  try {
    analytics?.logEvent(name, params);
  } catch {
    /* Firebase not configured — dev without google-services.json */
  }
}

export function logParseError(message: string) {
  logEvent('parse_error', { message: message.slice(0, 100) });
  try {
    crashlytics?.log(`parse_error: ${message}`);
  } catch {
    /* noop */
  }
}

export function recordError(error: Error) {
  try {
    crashlytics?.recordError(error);
  } catch {
    /* noop */
  }
}

/** Dev-only test crash — call from Settings */
export function testCrash() {
  if (crashlytics) {
    throw new Error('Test Crashlytics crash');
  }
}
