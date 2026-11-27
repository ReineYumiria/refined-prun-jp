import { getExtensionLocale, t } from '@src/infrastructure/i18n';
import { L } from '@src/infrastructure/prun-ui/i18n';

export function contractText(key: string, english: string, official?: () => string | undefined) {
  if (getExtensionLocale() !== 'ja') {
    return english;
  }
  const value = official?.();
  // These fixed labels must contain Japanese text to replace the Japanese fallback.
  return value && /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(value)
    ? value
    : t(key, english);
}

export function contractFulfillText() {
  const original = L.ContractCondition.fulfill() ?? 'Fulfill';
  return contractText('contracts.fulfill', original, () => original);
}
