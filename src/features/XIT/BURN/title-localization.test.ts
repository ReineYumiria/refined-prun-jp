import { describe, expect, it, vi } from 'vitest';
import './BURN';
import './BURNACT';

const mocks = vi.hoisted(() => ({
  locale: 'ja',
  descriptors: {} as Record<
    string,
    { name: (parameters: string[]) => string; description: string }
  >,
}));
vi.mock('@src/features/XIT/xit-registry', () => ({
  default: {
    add: (descriptor: {
      command: string;
      name: (parameters: string[]) => string;
      description: string;
    }) => {
      mocks.descriptors[descriptor.command] = descriptor;
    },
  },
}));
vi.mock('@src/infrastructure/i18n', async () => {
  const { createTranslator } = await import('@src/infrastructure/i18n/create-translator');
  return { t: createTranslator(() => mocks.locale) };
});
vi.mock('./BURN.vue', () => ({ default: {} }));
vi.mock('./BurnActWindow.vue', () => ({ default: {} }));
vi.mock('@src/features/XIT/ACT/actions/cx-buy/cx-buy', () => ({}));
vi.mock('@src/features/XIT/ACT/actions/mtra/mtra', () => ({}));
vi.mock('@src/features/XIT/ACT/material-groups/resupply/resupply', () => ({}));
vi.mock('@src/infrastructure/prun-api/data/sites', () => ({
  sitesStore: {
    getByPlanetNaturalIdOrName: (parameter: string) =>
      parameter === 'Known' ? { address: 'original-address' } : undefined,
  },
}));
vi.mock('@src/infrastructure/prun-api/data/addresses', () => ({
  getEntityNameFromAddress: () => 'My {Planet}',
}));

describe('BURN title localization', () => {
  it.each([
    ['ja', '物資収支', '物資収支・補充'],
    ['en', 'BURN', 'BURN RESUPPLY'],
    ['de', 'BURN', 'BURN RESUPPLY'],
  ])(
    'resolves %s at title creation without changing planet names or commands',
    (locale, burn, resupply) => {
      mocks.locale = locale;
      const parameters = Object.freeze(['Known']);
      expect(mocks.descriptors.BURN.name([])).toBe(burn);
      expect(mocks.descriptors.BURN.name([...parameters])).toBe(`${burn} - My {Planet}`);
      expect(mocks.descriptors.BURN.name(['Unknown'])).toBe(burn);
      expect(mocks.descriptors.BURNACT.name([])).toBe(resupply);
      expect(mocks.descriptors.BURNACT.name(['Known'])).toBe(`${resupply} - My {Planet}`);
      expect(mocks.descriptors.BURNACT.name(['Unknown'])).toBe(`${resupply} - Unknown`);
      expect(Object.keys(mocks.descriptors)).toEqual(['BURN', 'BURNACT']);
      expect(parameters).toEqual(['Known']);
      expect(mocks.descriptors.BURN.description).toBe(
        'Shows the number of days of consumables left.',
      );
    },
  );
});
