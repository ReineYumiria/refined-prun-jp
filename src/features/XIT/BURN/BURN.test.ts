import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, type Slots } from 'vue';
import { renderToString } from 'vue/server-renderer';
import BURN from './BURN.vue';
import { useTileState } from './tile-state';
import { userData } from '@src/store/user-data';

const mocks = vi.hoisted(() => ({
  locale: 'ja',
  empty: false,
  copy: undefined as (() => string) | undefined,
  sections: [] as { planetName: string; naturalId: string; burn: Record<string, unknown> }[],
}));

vi.mock('@src/infrastructure/i18n', async () => {
  const { createTranslator } = await import('@src/infrastructure/i18n/create-translator');
  return { t: createTranslator(() => mocks.locale) };
});
vi.mock('@src/infrastructure/prun-ui/prun-css', () => ({
  C: {
    Tooltip: {},
    Loading: {},
    RadioItem: {},
    forms: {},
    fonts: {},
    type: {},
    effects: {},
    InlineFlex: {},
    Button: {},
  },
}));
vi.mock('@src/infrastructure/prun-ui/buffers', () => ({ showBuffer: vi.fn() }));
vi.mock('@src/components/planet-context-menu/planet-context-menu', () => ({
  planetContextMenu: { showMenu: vi.fn() },
}));
vi.mock('@src/hooks/use-xit-parameters', () => ({ useXitParameters: () => [] }));
vi.mock('@src/features/XIT/BURN/tile-state', async () => {
  const { ref } = await import('vue');
  const states: Record<string, ReturnType<typeof ref>> = {};
  return {
    useTileState: (key: string) =>
      (states[key] ??= ref(key === 'expand' || key === 'excludeInbound' ? [] : key !== 'io')),
  };
});
vi.mock('@src/store/user-data', () => ({ userData: { settings: { burn: { resupply: 10 } } } }));
vi.mock('@src/infrastructure/prun-api/data/sites', () => ({
  sitesStore: {
    all: {
      get value() {
        return mocks.empty
          ? []
          : [
              { name: 'Alpha', id: 'A' },
              { name: 'Beta', id: 'B' },
            ];
      },
    },
  },
}));
vi.mock('@src/infrastructure/prun-api/data/materials', () => ({
  materialsStore: { getByTicker: (ticker: string) => ({ ticker }) },
}));
vi.mock('@src/core/burn', () => ({
  clampNearZeroDailyAmount: (value: number) => value,
  getInboundShips: () => [{}],
  getPlanetBurn: (site: { name: string; id: string }) => ({
    planetName: site.name,
    naturalId: site.id,
    storeId: 'unchanged-storage-id',
    burn: {
      RAT: {
        input: 1,
        workforce: 1,
        output: 0,
        inventory: 10,
        inboundInventory: 4,
        remainingAllocation: 1,
        dailyAmount: -2,
        daysLeft: 7.5,
        type: 'input',
      },
      FE: {
        input: 1,
        workforce: 0,
        output: 3,
        inventory: 5,
        inboundInventory: 0,
        remainingAllocation: 0,
        dailyAmount: 2,
        daysLeft: Infinity,
        type: 'output',
      },
    },
  }),
}));
vi.mock('@src/util', () => ({ comparePlanets: (a: string, b: string) => a.localeCompare(b) }));
vi.mock('@src/features/XIT/BURN/utils', () => ({
  countDays: () => 7.5,
  formatBurnDays: (days: number) => String(days),
  burnDaysClass: () => ({}),
  getSortedTickers: (planet: { burn: Record<string, unknown> }) =>
    Object.keys(planet.burn).map(ticker => ({ ticker })),
}));
vi.mock('@src/features/XIT/BURN/MaterialRow.vue', () => ({ default: { render: () => null } }));
vi.mock('@src/features/XIT/BURN/BurnSection.vue', async () => {
  const { h } = await import('vue');
  const { default: PlanetHeader } = await import('./PlanetHeader.vue');
  return {
    default: {
      props: ['burn'],
      setup: (props: { burn: (typeof mocks.sections)[number] }) => {
        mocks.sections.push(props.burn);
        return () =>
          h('tbody', [
            h(PlanetHeader, { burn: props.burn, hasInboundShips: true, onClick: () => undefined }),
          ]);
      },
    },
  };
});
vi.mock('@src/components/CopyButton.vue', async () => {
  const { h } = await import('vue');
  return {
    default: {
      props: ['copyFn', 'copiedTooltip'],
      setup: (
        props: { copyFn: () => string; copiedTooltip: string },
        { slots }: { slots: Slots },
      ) => {
        mocks.copy = props.copyFn;
        return () => h('button', { title: props.copiedTooltip }, slots.default?.());
      },
    },
  };
});

beforeEach(() => {
  mocks.locale = 'ja';
  mocks.empty = false;
  mocks.sections = [];
  mocks.copy = undefined;
  for (const key of ['red', 'yellow', 'green', 'inf', 'prod', 'wf'] as const) {
    useTileState(key).value = true;
  }
  useTileState('io').value = false;
  useTileState('excludeInbound').value = [];
  useTileState('expand').value = [];
});

describe('BURN localization boundaries', () => {
  it('explains an empty result in Japanese and English without adding exported rows', async () => {
    mocks.empty = true;
    try {
      expect(await renderToString(createSSRApp(BURN))).toContain('表示対象の拠点がありません。');
      expect(mocks.copy!()).toBe('Planet\tTicker\tInv\tBurn/day\tNeed\tDays');
      mocks.locale = 'en';
      expect(await renderToString(createSSRApp(BURN))).toContain('No matching bases.');
      expect(mocks.copy!()).toBe('Planet\tTicker\tInv\tBurn/day\tNeed\tDays');
    } finally {
      mocks.empty = false;
    }
  });

  it('renders Japanese and English while keeping calculations, settings and clipboard text identical', async () => {
    const saved = JSON.stringify(userData);
    const japanese = await renderToString(createSSRApp(BURN));
    expect(japanese).toContain('在庫');
    expect(japanese).toContain('日次収支');
    expect(japanese).toContain('補充必要量');
    expect(japanese).toContain('残存日数');
    expect(japanese).toContain('コピーしました！');
    expect(japanese).toContain('全体');
    expect(japanese).toContain('入港予定の貨物を含みます。クリックすると除外します。');
    const copy = mocks.copy!();
    expect(copy).toBe(
      'Planet\tTicker\tInv\tBurn/day\tNeed\tDays\nAlpha\tRAT\t15\t-2\t5\t7\nAlpha\tFE\t5\t2\t0\t\nBeta\tRAT\t15\t-2\t5\t7\nBeta\tFE\t5\t2\t0\t\nOverall\tRAT\t30\t-4\t10\t7\nOverall\tFE\t10\t4\t0\t',
    );
    const values = JSON.stringify(mocks.sections);
    mocks.sections = [];
    mocks.locale = 'en';
    const english = await renderToString(createSSRApp(BURN));
    expect(english).toContain('Inv');
    expect(english).toContain('COPY');
    expect(english).not.toContain('在庫');
    expect(mocks.copy!()).toBe(copy);
    expect(JSON.stringify(mocks.sections)).toBe(values);
    expect(JSON.stringify(userData)).toBe(saved);
    expect(mocks.sections.at(-1)?.planetName).toBe('Overall');
  });

  it('keeps I/O export semantics and production/workforce filters', async () => {
    useTileState('io').value = true;
    const html = await renderToString(createSSRApp(BURN));
    expect(html).toContain('消費');
    expect(html).toContain('生産');
    expect(html).toContain('純増減');
    expect(mocks.copy!()).toContain('Alpha\tRAT\t15\t2\t0\t-2\t5\t7');
    expect(mocks.copy!()).toContain('Alpha\tFE\t5\t1\t3\t2\t0\t');
    useTileState('prod').value = false;
    mocks.sections = [];
    await renderToString(createSSRApp(BURN));
    expect(mocks.copy!()).not.toContain('\tFE\t');
    expect(mocks.copy!()).toContain('\tRAT\t');
    useTileState('wf').value = false;
    mocks.sections = [];
    await renderToString(createSSRApp(BURN));
    expect(mocks.copy!()).toBe('Planet\tTicker\tInv\tIn\tOut\tNet\tNeed\tDays');
  });

  it('keeps inbound exclusion and ignores color filters when copying', async () => {
    useTileState('excludeInbound').value = ['A'];
    for (const key of ['red', 'yellow', 'green', 'inf'] as const) {
      useTileState(key).value = false;
    }
    await renderToString(createSSRApp(BURN));
    expect(mocks.copy!()).toContain('Alpha\tRAT\t11\t-2\t9\t5');
    expect(mocks.copy!()).toContain('Overall\tRAT\t26\t-4\t14\t6');
  });
});
