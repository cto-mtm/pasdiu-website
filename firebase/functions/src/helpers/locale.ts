/** Locales the site ships in — keep in sync with the i18n config in www/nuxt.config.ts. */
export const LOCALES = ["en", "es"] as const;
export type Locale = (typeof LOCALES)[number];

/**
 * Narrow an untrusted value to a supported locale, falling back to English.
 * Only ever returns a value from LOCALES, so it is safe to use as a lookup key
 * in fixed-content emails.
 */
export function toLocale(value: unknown): Locale {
  return (LOCALES as readonly unknown[]).includes(value) ? (value as Locale) : "en";
}
