import { getExtensionLocale, t } from '@src/infrastructure/i18n';

export function repairText(key: string, english: string, official?: () => string | undefined) {
  if (getExtensionLocale() !== 'ja') {
    return english;
  }
  const value = official?.();
  // An untranslated official label must not hide the Japanese fallback.
  return value && /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(value)
    ? value
    : t(`repair.${key}`, english);
}
