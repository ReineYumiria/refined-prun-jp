import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import FIN from './FIN.vue';
import FINPR from './FINPR.vue';
import FINBS from '../FINBS/FINBS.vue';
import HistoryChart from '../FINCH/HistoryChart.vue';
import LineChart from '../FINCH/LineChart.vue';
import PieChart from '../FINCH/PieChart.vue';
import FinancialSettings from '../SET/FIN.vue';
import { financialText } from './financial-text';
import { charts } from '../FINCH/charts';
import { userData } from '@src/store/user-data';
import * as summary from '@src/core/balance/balance-sheet-summary';
import type { PartialBalanceSheet } from '@src/core/balance/balance-sheet';
import './FIN';
import './FINPR';
import '../FINBS/FINBS';
import '../FINCH/FINCH';

const mocks = vi.hoisted(() => ({
  locale: 'ja',
  official: 'Equity',
  currentOfficial: 'Current Assets',
  sheet: {} as PartialBalanceSheet,
  figures: {} as Record<string, number | undefined>,
  plots: [] as { data: unknown; options: unknown }[],
  titles: {} as Record<string, () => string>,
  operations: vi.fn(),
}));
vi.mock('@src/infrastructure/i18n', async () => {
  const { createTranslator } = await import('@src/infrastructure/i18n/create-translator');
  return { t: createTranslator(() => mocks.locale), getExtensionLocale: () => mocks.locale };
});
vi.mock('@src/infrastructure/prun-ui/i18n', () => ({
  L: {
    FinanceOverviewPanel: {
      indicators: {
        equity: () => mocks.official,
        assets: { current: () => mocks.currentOfficial },
      },
    },
  },
}));
vi.mock('@src/infrastructure/prun-ui/prun-css', () => ({ C: new Proxy({}, { get: () => ({}) }) }));
vi.mock('@src/features/XIT/xit-registry', () => ({
  default: {
    add: (descriptor: { command: string[]; name: () => string }) => {
      mocks.titles[descriptor.command[0]] = descriptor.name;
    },
  },
}));
vi.mock('@src/store/user-data', async () => ({
  userData: (await import('vue')).reactive({
    fullEquityMode: true,
    settings: { financial: { mmMaterials: 'RAT', ignoredMaterials: 'H2O' } },
    balanceHistory: { v1: [], v2: [] },
  }),
  clearBalanceHistory: mocks.operations,
}));
vi.mock('@src/core/balance/balance-sheet-live', () => ({
  liveBalanceSheet: {
    get value() {
      return mocks.sheet;
    },
  },
  liveBalanceSummary: new Proxy({}, { get: (_target, key) => mocks.figures[String(key)] }),
}));
vi.mock('@src/core/financials', () => ({
  calculateLocationAssets: () => [
    { name: 'Planet {Name}', current: 0, nonCurrent: -25, total: -25 },
  ],
}));
vi.mock('@src/infrastructure/prun-api/data/sites', () => ({
  sitesStore: { all: { value: [{ name: 'Site A' }] } },
}));
vi.mock('@src/core/profitability', () => ({
  calculateSiteProfitability: () => ({
    name: 'Planet {Name}',
    cost: 80,
    repairs: 30,
    revenue: 100,
    profit: -10,
    margin: -0.1,
  }),
}));
vi.mock('@src/store/user-data-balance', () => ({
  balanceHistory: {
    get value() {
      return [mocks.sheet];
    },
  },
  lastBalance: { value: undefined },
  previousBalance: { value: undefined },
  canCollectFinDataPoint: () => false,
  collectFinDataPoint: mocks.operations,
}));
vi.mock('@src/store/user-data-tiles', async () => {
  const { ref } = await import('vue');
  return { useTileState: (_key: string, initial: unknown) => ref(initial) };
});
vi.mock('@src/hooks/use-xit-parameters', () => ({ useXitParameters: () => [] }));
vi.mock('@src/infrastructure/prun-ui/buffers', () => ({ showBuffer: mocks.operations }));
vi.mock('@src/infrastructure/prun-ui/tile-overlay', () => ({
  showConfirmationOverlay: mocks.operations,
}));
vi.mock('@src/utils/json-file', () => ({
  uploadJson: mocks.operations,
  downloadJson: mocks.operations,
}));
vi.mock('@src/infrastructure/storage/user-data-finmerge', () => ({
  validateBackup: () => false,
  mergeUserDataBackups: () => undefined,
}));
vi.mock('@src/utils/format', () => ({
  getAppliedTimeZone: () => 'DEFAULT',
  createConfiguredAbsoluteFormatter: () => (timestamp: number) => String(timestamp),
  fixed0: (x: number) => String(Math.round(x)),
  fixed01: (x: number) => String(x),
  fixed1: (x: number) => x.toFixed(1),
  fixed2: (x: number) => x.toFixed(2),
  formatCurrency: (x?: number) => (x === undefined ? '--' : `${x} ICA`),
  percent0: (x: number) => `${(x * 100).toFixed(0)}%`,
  percent1: (x: number) => `${(x * 100).toFixed(1)}%`,
  percent2: (x: number) => `${(x * 100).toFixed(2)}%`,
  hhmm: (x: number) => String(x),
  ddmm: (x: number) => String(x),
  ddmmyyyy: (x: number) => String(x),
}));
vi.mock('chartjs-plugin-zoom', () => ({ default: { id: 'zoom' } }));
vi.mock('chartjs-plugin-datalabels', () => ({ default: { id: 'datalabels' } }));
vi.mock('vue-chartjs', async () => {
  const { h } = await import('vue');
  const plot = {
    props: ['data', 'options', 'plugins'],
    setup: (props: { data: unknown; options: unknown }) => {
      mocks.plots.push({ data: props.data, options: props.options });
      return () => h('span', 'Chart');
    },
  };
  return { Line: plot, Pie: plot };
});

beforeEach(() => {
  mocks.locale = 'ja';
  mocks.official = 'Equity';
  mocks.currentOfficial = 'Current Assets';
  userData.fullEquityMode = true;
  mocks.sheet = {
    timestamp: 1700000000000,
    assets: {
      total: 865,
      current: {
        total: 285,
        cashAndCashEquivalents: {
          total: 160,
          cash: 100,
          deposits: { total: 50, cx: 20, fx: 30 },
          mmMaterials: 10,
        },
        accountsReceivable: 40,
        loansReceivable: { total: 55, principal: 50, interest: 5 },
        inventory: { total: 30 },
      },
      nonCurrent: {
        total: 580,
        buildings: { total: 180 },
        ships: { total: 360 },
        longTermReceivables: { total: 25 },
        intangibleAssets: { total: 15 },
      },
    },
    liabilities: {
      total: 155,
      current: {
        total: 105,
        accountsPayable: 50,
        materialsPayable: 20,
        loansPayable: { total: 35, principal: 30, interest: 5 },
      },
      nonCurrent: { total: 50, longTermPayables: { total: 50 } },
    },
  };
  mocks.figures = {
    quickAssets: 255,
    currentAssets: 285,
    assets: 865,
    equity: 710,
    quickLiabilities: 85,
    currentLiabilities: 105,
    liabilities: 155,
    liquidationValue: 335,
    acidTestRatio: 3,
    debtRatio: 155 / 865,
  };
  mocks.plots = [];
  mocks.operations.mockClear();
});

describe('financial localization', () => {
  it('uses Japanese official labels, falls back from English and preserves hierarchy, English and unknown labels', () => {
    expect(financialText('Equity')).toBe('純資産');
    mocks.official = '公式純資産';
    expect(financialText('Equity')).toBe('公式純資産');
    expect(financialText('-- Cash')).toBe('-- 現金');
    expect(financialText('Loans Principal')).toBe('元本');
    expect(financialText('Unknown company')).toBe('Unknown company');
    expect(financialText('Smoothing: {value}', { value: '10%' })).toBe('平滑化：10%');
    mocks.locale = 'en';
    expect(financialText('Equity')).toBe('Equity');
    expect(financialText('-- Cash')).toBe('-- Cash');
    expect(financialText('Smoothing: {value}', { value: '10%' })).toBe('Smoothing: 10%');
  });

  it('localizes the four real command titles without changing identifiers', () => {
    expect(Object.keys(mocks.titles)).toEqual(['FIN', 'FINPR', 'FINBS', 'FINCH']);
    expect(Object.values(mocks.titles).map(x => x())).toEqual([
      '財務概要',
      '拠点別推定収益性',
      '貸借対照表',
      '財務グラフ',
    ]);
    mocks.locale = 'en';
    expect(Object.values(mocks.titles).map(x => x())).toEqual([
      'Financial overview',
      'Profitability Report',
      'Balance Statement',
      'Financial Charts',
    ]);
  });

  it('preserves actual balance formulas and input records in both locales', () => {
    const original = JSON.stringify(mocks.sheet);
    for (const locale of ['ja', 'en']) {
      mocks.locale = locale;
      expect(summary.calcQuickAssets(mocks.sheet)).toBe(255);
      expect(summary.calcQuickLiabilities(mocks.sheet)).toBe(85);
      expect(summary.calcAcidTestRatio(mocks.sheet)).toBe(3);
      expect(summary.calcDebtRatio(mocks.sheet)).toBe(155 / 865);
      expect(summary.calcEquity(mocks.sheet)).toBe(710);
      expect(summary.calcLiquidationValue(mocks.sheet)).toBe(335);
    }
    expect(JSON.stringify(mocks.sheet)).toBe(original);
  });

  it.each([
    [undefined, '--'],
    [Infinity, 'N/A'],
    [-Infinity, 'N/A'],
    [0, '0.00'],
    [-0.2, '-0.20'],
    [1001, '&gt; 1,000'],
  ] as const)('keeps ratio formatting for %s', async (value, formatted) => {
    mocks.figures.acidTestRatio = value;
    const japanese = await renderToString(createSSRApp(FIN));
    mocks.locale = 'en';
    const english = await renderToString(createSSRApp(FIN));
    for (const html of [japanese, english]) {
      expect(html).toContain(formatted);
      expect(html).toContain('-25');
      expect(html).toContain('0');
      expect(html).toContain('Planet {Name}');
      expect(html).toContain('255 ICA');
    }
  });

  it('renders FIN, FINPR and FINBS Japanese labels while keeping numbers and English labels', async () => {
    expect(await renderToString(createSSRApp(FIN))).toContain('短期金銭債務');
    const japaneseProfit = await renderToString(createSSRApp(FINPR));
    expect(japaneseProfit).toContain('推定産出額');
    expect(japaneseProfit).toContain('-10');
    expect(japaneseProfit).toContain('-10.00%');
    expect(await renderToString(createSSRApp(FINBS))).toContain('非流動資産');
    mocks.locale = 'en';
    expect(await renderToString(createSSRApp(FINPR))).toContain('Revenue');
    expect(await renderToString(createSSRApp(FINBS))).toContain('Current Period');
  });

  it('translates chart options and axes without changing IDs, selectors, series or plot values', async () => {
    const definitions = charts.value.map(x => ({
      value: x.value,
      getValue: x.getValue,
      deriveSeries: x.deriveSeries,
      unit: x.unit,
    }));
    const original = JSON.stringify(mocks.sheet);
    const japanese = await renderToString(createSSRApp(HistoryChart));
    expect(japanese).toContain('純資産');
    expect(japanese).toContain('value="EQUITY"');
    const first = mocks.plots.at(-1)!;
    const firstOptions = first.options as { scales: { x: { title: { text: string } } } };
    expect(firstOptions.scales.x.title.text).toBe('日付');
    mocks.locale = 'en';
    const english = await renderToString(createSSRApp(HistoryChart));
    expect(english).toContain('Equity');
    expect(english).toContain('value="EQUITY"');
    const last = mocks.plots.at(-1)!;
    const series = (plot: typeof first) =>
      (plot.data as { datasets: { data: unknown }[] }).datasets.map(x => x.data);
    expect(series(first)).toEqual(series(last));
    expect(
      charts.value.map(x => ({
        value: x.value,
        getValue: x.getValue,
        deriveSeries: x.deriveSeries,
        unit: x.unit,
      })),
    ).toEqual(definitions);
    expect(JSON.stringify(mocks.sheet)).toBe(original);
  });

  it('keeps negative, zero and positive plot values and pie totals unchanged', async () => {
    const values = [-10, 0, 20];
    const timestamps = [1, 2, 3];
    await renderToString(createSSRApp(LineChart, { xdata: timestamps, ydata: values }));
    expect(
      (mocks.plots.at(-1)!.data as { datasets: { data: number[] }[] }).datasets[0].data,
    ).toEqual(values);
    const labels = Array.from({ length: 22 }, (_, i) => `Planet ${i}`);
    const quantities = labels.map((_, i) => i);
    await renderToString(createSSRApp(PieChart, { labelData: labels, numericalData: quantities }));
    const data = mocks.plots.at(-1)!.data as { labels: string[]; datasets: { data: number[] }[] };
    expect(data.labels[20]).toBe('その他');
    expect(data.labels[0]).toBe('Planet 0');
    expect(data.datasets[0].data).toEqual(quantities);
    expect(labels[20]).toBe('Planet 20');
  });

  it('localizes financial settings and merge help without collecting, deleting, uploading or saving data', async () => {
    const original = JSON.stringify(userData);
    const japanese = await renderToString(createSSRApp(FinancialSettings));
    expect(japanese).toContain('純資産の集計範囲');
    expect(japanese).toContain('財務バックアップを統合');
    expect(japanese).toContain('RAT');
    expect(japanese).toContain('H2O');
    mocks.locale = 'en';
    expect(await renderToString(createSSRApp(FinancialSettings))).toContain('Equity Mode');
    expect(JSON.stringify(userData)).toBe(original);
    expect(mocks.operations).not.toHaveBeenCalled();
  });
});
