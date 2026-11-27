import { beforeEach, describe, expect, it, vi } from 'vitest';
import { featureName, featureDescription, filterFeatures } from './feature-text';
import { settingsOptions, settingsText } from '@src/infrastructure/i18n/settings-text';

const mocks = vi.hoisted(() => ({ locale: 'ja' }));
vi.mock('@src/infrastructure/i18n', async () => {
  const { createTranslator } = await import('@src/infrastructure/i18n/create-translator');
  return { t: createTranslator(() => mocks.locale) };
});
const price = { id: 'cxpo-auto-price', description: 'CXPO: Adds automatic price calculation.' };
const sidebar = {
  id: 'custom-left-sidebar',
  description: 'Makes the sidebar on the left customizable via settings.',
};
const advanced = {
  id: 'bbl-hide-book-value',
  description: 'BBL: Hides the "Book value" row.',
  advanced: true,
};
const features = [price, sidebar, advanced];
beforeEach(() => {
  mocks.locale = 'ja';
});

describe('feature translation and bilingual search', () => {
  it('adds a Japanese name while retaining the original feature data', () => {
    const original = JSON.stringify(features);
    expect(featureName(price)).toBe('注文価格の自動計算');
    expect(featureDescription(price)).toBe('CXPO：価格の自動計算を追加します。');
    expect(JSON.stringify(features)).toBe(original);
    mocks.locale = 'en';
    expect(featureName(price)).toBe(price.id);
    expect(featureDescription(price)).toBe(price.description);
  });

  it.each([
    ['注文価格', 'cxpo-auto-price'],
    ['価格の自動計算を追加', 'cxpo-auto-price'],
    ['automatic price', 'cxpo-auto-price'],
    ['cxpo-auto-price', 'cxpo-auto-price'],
    ['CXPO', 'cxpo-auto-price'],
    ['CXPO 自動計算', 'cxpo-auto-price'],
    ['左サイドバー', 'custom-left-sidebar'],
    ['帳簿価額', 'bbl-hide-book-value'],
  ])('finds %s without changing the returned feature identity', (query, id) => {
    const results = filterFeatures(features, query);
    expect(results.map(x => x.id)).toContain(id);
    expect(results.find(x => x.id === id)).toBe(features.find(x => x.id === id));
  });

  it('retains OR matching and underscore handling', () => {
    expect(filterFeatures(features, 'CXPO BBL')).toEqual([price, advanced]);
    expect(filterFeatures(features, 'CXPO 未知語')).toEqual([price]);
    expect(filterFeatures([{ id: 'custom_id', description: 'Unknown' }], 'custom_id')).toHaveLength(
      1,
    );
  });

  it.each(['', '   ', '!!!', '🚀'])(
    'keeps the full list for empty or symbol-only input %j',
    query => {
      expect(filterFeatures(features, query)).toBe(features);
    },
  );

  it('returns no results for an unmatched word', () => {
    expect(filterFeatures(features, '該当しない機能')).toEqual([]);
  });

  it('searches Japanese in an English UI without changing English labels', () => {
    mocks.locale = 'en';
    expect(filterFeatures(features, '左サイドバー')).toEqual([sidebar]);
    expect(featureDescription(sidebar)).toBe(sidebar.description);
    expect(filterFeatures(features, 'PRICE')).toEqual([price]);
  });

  it('falls back for new or revised upstream descriptions without applying a stale translation', () => {
    const changed = { ...price, description: 'New upstream behavior {raw}' };
    expect(featureName(changed)).toBe(changed.id);
    expect(featureDescription(changed)).toBe(changed.description);
    expect(featureDescription({ id: 'new-feature', description: 'Unknown {raw}' })).toBe(
      'Unknown {raw}',
    );
    expect(filterFeatures([changed], 'New upstream')).toEqual([changed]);
    expect(filterFeatures([changed], '自動計算')).toEqual([]);
  });

  it('translates option labels without changing values or objects supplied by the caller', () => {
    const options = [
      { label: 'Smooth', value: 'SMOOTH' },
      { label: 'Custom', value: 'CUSTOM' },
      { label: '₳', value: 'AIC' },
    ];
    const original = JSON.stringify(options);
    expect(settingsOptions(options)).toEqual([
      { label: '平均足（Smooth）', value: 'SMOOTH' },
      { label: '独自設定', value: 'CUSTOM' },
      { label: '₳', value: 'AIC' },
    ]);
    expect(JSON.stringify(options)).toBe(original);
    mocks.locale = 'en';
    expect(settingsOptions(options)).toEqual(options);
    expect(settingsText('Unknown {name}')).toBe('Unknown {name}');
    expect(settingsText('__proto__')).toBe('__proto__');
    expect(settingsText(undefined)).toBeUndefined();
  });
});
