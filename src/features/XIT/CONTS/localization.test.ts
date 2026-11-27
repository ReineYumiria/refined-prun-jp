import { describe, expect, it, vi } from 'vitest';
import { contractText } from './localization';
import { friendlyConditionText } from './utils';

const mocks = vi.hoisted(() => ({ locale: 'ja', official: undefined as string | undefined }));
vi.mock('@src/infrastructure/i18n', async () => {
  const { createTranslator } = await import('@src/infrastructure/i18n/create-translator');
  return { t: createTranslator(() => mocks.locale), getExtensionLocale: () => mocks.locale };
});
vi.mock('@src/infrastructure/prun-ui/i18n', () => ({
  L: {},
}));

describe('contract display localization', () => {
  it('prefers official Japanese, rejects English-only official labels and preserves unknown types', () => {
    mocks.locale = 'ja';
    mocks.official = '公式の取引相手';
    expect(contractText('contracts.partner', 'Partner', () => mocks.official)).toBe(
      '公式の取引相手',
    );
    mocks.official = 'Partner';
    expect(contractText('contracts.partner', 'Partner', () => mocks.official)).toBe('取引相手');
    expect(contractText('missing', 'Untranslated')).toBe('Untranslated');
    expect(friendlyConditionText('FUTURE_CONDITION' as PrunApi.ContractConditionType)).toBe(
      'FUTURE_CONDITION',
    );
    mocks.locale = 'en';
    expect(
      contractText('contracts.partner', 'Partner', () => {
        throw Error('Do not evaluate');
      }),
    ).toBe('Partner');
  });
});
