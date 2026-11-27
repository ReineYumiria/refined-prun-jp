import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import PROD from './PROD.vue';
import './PROD';
import { productionText, productionEnumText } from './localization';
import { useTileState } from './tile-state';
import type { PlatformProduction } from '@src/core/production';

const mocks = vi.hoisted(() => ({
  locale: 'ja',
  englishHeaders: false,
  now: 1800000000000,
  line: undefined as PlatformProduction | undefined,
  title: undefined as ((parameters: string[]) => string) | undefined,
}));
vi.mock('@src/features/XIT/xit-registry', () => ({
  default: {
    add: (descriptor: { name: (parameters: string[]) => string }) => {
      mocks.title = descriptor.name;
    },
  },
}));
vi.mock('@src/infrastructure/prun-api/data/addresses', () => ({
  getEntityNameFromAddress: () => 'My Planet',
}));
vi.mock('@src/infrastructure/i18n', async () => {
  const { createTranslator } = await import('@src/infrastructure/i18n/create-translator');
  return { t: createTranslator(() => mocks.locale), getExtensionLocale: () => mocks.locale };
});
vi.mock('@src/infrastructure/prun-ui/i18n', () => ({
  L: {
    ProductionLines: {
      table: {
        header: {
          planet: () => (mocks.englishHeaders ? 'Planet' : '公式惑星'),
          efficiency: () => (mocks.englishHeaders ? 'Efficiency' : '公式効率'),
          slots: () => (mocks.englishHeaders ? 'Slots' : '公式枠'),
        },
      },
    },
    ProductionQueue: { figures: { productionLineCondition: () => '公式状態' } },
    EfficiencyFactor: { EXPERTS: () => '公式専門家' },
    ExpertiseCategory: { CHEMISTRY: () => '公式化学' },
  },
  localizationTree: {
    EfficiencyFactor: { EXPERTS: () => undefined },
    ExpertiseCategory: { CHEMISTRY: () => undefined },
  },
  lookupLocalization: (node: Record<string, () => string>, key: string) => node[key],
}));
vi.mock('@src/infrastructure/prun-ui/prun-css', () => ({ C: new Proxy({}, { get: () => ({}) }) }));
vi.mock('@src/hooks/use-xit-parameters', () => ({ useXitParameters: () => [] }));
vi.mock('@src/utils/dayjs', async () => ({
  timestampEachMinute: (await import('vue')).ref(mocks.now),
}));
vi.mock('@src/utils/format', () => ({
  createConfiguredAbsoluteFormatter: () => (timestamp: number) => String(timestamp),
  percent0: (x: number) => `${Math.round(x * 100)}%`,
  percent2: (x: number) => `${(x * 100).toFixed(2)}%`,
}));
vi.mock('@src/components/BuildingIcon.vue', () => ({ default: { render: () => null } }));
vi.mock('@src/components/MaterialIcon.vue', () => ({
  default: { props: ['ticker'], template: '<span>{{ ticker }}</span>' },
}));
vi.mock('@src/infrastructure/prun-ui/buffers', () => ({ showBuffer: vi.fn() }));
vi.mock('@src/infrastructure/prun-api/data/sites', async () => ({
  sitesStore: {
    all: (await import('vue')).ref([{ siteId: 'site-id' }]),
    getByPlanetNaturalIdOrName: (name: string) =>
      name === 'Known' ? { address: 'address-id' } : undefined,
  },
}));
vi.mock('@src/core/production', () => ({
  getPlanetProduction: () => ({
    site: { siteId: 'site-id' },
    planetName: 'My Planet',
    naturalId: 'AA-001',
    storeId: 'original-store-id',
    production: [mocks.line],
  }),
}));
vi.mock('./tile-state', async () => {
  const { ref } = await import('vue');
  const state: Record<string, ReturnType<typeof ref>> = {};
  return {
    useTileState: (key: string) =>
      (state[key] ??= ref(
        key === 'expandPlanets' ? ['AA-001'] : key === 'expandInfo' ? ['line-id'] : true,
      )),
  };
});

function order(minutes: number, ticker = 'RAT') {
  return {
    recipeId: `recipe-${minutes}`,
    outputs: [{ amount: 12, material: { ticker } }],
    completion: { timestamp: mocks.now + minutes * 60000 },
  } as PrunApi.ProductionOrder;
}

beforeEach(() => {
  mocks.locale = 'ja';
  mocks.englishHeaders = false;
  mocks.line = {
    id: 'line-id',
    reactorTicker: 'FP',
    capacity: 6,
    activeCapacity: 2,
    inactiveCapacity: 4,
    efficiency: 1.25,
    condition: 0.9,
    efficiencyFactors: [
      { type: 'EXPERTS', expertiseCategory: 'CHEMISTRY', effectivity: 1, value: 0.2 },
    ],
    orders: [order(61), order(61), order(60), order(0), order(60001)],
    queuedOrders: [order(4, 'FE')],
  };
  for (const key of ['production', 'inactive', 'queue', 'notQueued', 'headers'] as const) {
    useTileState(key).value = true;
  }
});

describe('production localization', () => {
  it('uses Japanese header fallbacks when the official dictionary returns English', async () => {
    mocks.englishHeaders = true;
    const japanese = await renderToString(createSSRApp(PROD));
    for (const label of ['惑星', '効率', 'スロット']) {
      expect(japanese).toContain(label);
    }
    expect(japanese).not.toContain('>Planet<');
    mocks.locale = 'en';
    const english = await renderToString(createSSRApp(PROD));
    for (const label of ['Planet', 'Efficiency', 'Slots']) {
      expect(english).toContain(label);
    }
  });

  it('localizes titles when requested and keeps command parameters and planet names', () => {
    expect(mocks.title!([])).toBe('生産概要');
    expect(mocks.title!(['Known'])).toBe('生産概要 - My Planet');
    mocks.locale = 'en';
    expect(mocks.title!([])).toBe('PRODUCTION OVERVIEW');
    expect(mocks.title!(['Known'])).toBe('PRODUCTION OVERVIEW - My Planet');
    expect(mocks.title!(['Unknown'])).toBe('PRODUCTION OVERVIEW');
  });

  it('prefers official Japanese text and keeps exact English without evaluating official getters', () => {
    expect(productionText('production.planet', 'Planet', () => '公式惑星')).toBe('公式惑星');
    expect(productionText('production.planet', 'Planet', () => undefined)).toBe('惑星');
    expect(productionText('missing', 'Original')).toBe('Original');
    expect(productionEnumText('EfficiencyFactor', 'EXPERTS', 'Experts')).toBe('公式専門家');
    expect(productionEnumText('EfficiencyFactor', 'FERTILITY', 'Fertility')).toBe('肥沃度');
    expect(productionEnumText('ExpertiseCategory', 'UNKNOWN', 'Unknown')).toBe('Unknown');
    mocks.locale = 'en';
    expect(
      productionText('production.planet', 'Planet', () => {
        throw Error('Must not evaluate');
      }),
    ).toBe('Planet');
  });

  it('translates the real overview and order table while preserving times, grouping, amounts and input data', async () => {
    const original = JSON.stringify(mocks.line);
    const japanese = await renderToString(createSSRApp(PROD));
    for (const text of [
      '公式惑星',
      '公式効率',
      '公式枠',
      '詳細',
      '公式専門家',
      '公式化学',
      'あと1時間1分',
      'あと60分',
      'まもなく完了',
      'あと1000時間1分',
      '生産待ち',
      '未稼働',
      'x2',
      '24',
      '125%',
    ]) {
      expect(japanese).toContain(text);
    }
    mocks.locale = 'en';
    const english = await renderToString(createSSRApp(PROD));
    for (const text of [
      'Planet',
      'Efficiency',
      'Slots',
      'INFO',
      'Experts',
      'Chemistry',
      'in 1h 1m',
      'in 60m',
      'Finishing...',
      'in 1000h 1m',
      'Queued',
      'Inactive',
      'x2',
      '24',
      '125%',
    ]) {
      expect(english).toContain(text);
    }
    expect(english).not.toContain('公式');
    expect(JSON.stringify(mocks.line)).toBe(original);
  });

  it('keeps empty queue placeholders and production filter behavior', async () => {
    mocks.line!.orders = [];
    mocks.line!.activeCapacity = 0;
    mocks.line!.queuedOrders = [];
    expect(await renderToString(createSSRApp(PROD))).toContain('生産待ちなし');
    for (const key of ['production', 'inactive', 'queue', 'notQueued'] as const) {
      useTileState(key).value = false;
    }
    expect(await renderToString(createSSRApp(PROD))).not.toContain('My Planet');
  });
});
