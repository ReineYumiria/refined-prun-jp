import IntlMessageFormat from 'intl-messageformat';
import { ja } from './ja';

export function resolveExtensionLocale(preferredLocale?: string, cookieLocale?: string) {
  const preference = preferredLocale?.trim();
  const locale = (preference === '' ? undefined : preference) ?? cookieLocale?.trim();
  return /^ja(?:-|$)/i.test(locale?.replaceAll('_', '-') ?? '') ? 'ja' : 'en';
}

export function createTranslator(
  getLocale: () => string | undefined,
  translations: Readonly<Record<string, string>> = ja,
) {
  return (key: string, english: string, values?: Record<string, string | number>): string => {
    const locale = resolveExtensionLocale(getLocale());
    const translated = Object.hasOwn(translations, key) ? translations[key] : undefined;
    const message = locale === 'ja' ? (translated ?? english) : english;
    return values ? String(new IntlMessageFormat(message, locale).format(values)) : message;
  };
}
